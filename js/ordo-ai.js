
/* =========================================
   ORDO AI — MOTOR INTELIGENTE
   Versão 1.0 — Análise académica
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const resultsArea = document.getElementById("ordo-ai-results");
    const resultsTitle = document.getElementById("ordo-ai-results-title");
    const resultsDescription = document.getElementById("ordo-ai-results-description");
    const resultsContent = document.getElementById("ordo-ai-results-content");

    const actionCards = document.querySelectorAll(
        "[data-ordo-ai-action]"
    );

    if (
        !resultsArea ||
        !resultsTitle ||
        !resultsDescription ||
        !resultsContent
    ) {
        console.error("ORDO AI: área de resultados não encontrada.");
        return;
    }

    // =====================================
    // UTILITÁRIOS
    // =====================================

    function today() {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        return date;
    }

    function parseDate(value) {
        if (!value) return null;

        const date = new Date(value + "T00:00:00");

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function daysUntil(value) {
        const date = parseDate(value);
        if (!date) return null;

        return Math.round(
            (date - today()) / 86400000
        );
    }

    function addDays(date, amount) {
        const result = new Date(date);
        result.setDate(result.getDate() + amount);
        return result;
    }

    function formatDate(value) {
        const date = parseDate(value);

        return date
            ? date.toLocaleDateString("pt-PT", {
                day: "numeric",
                month: "long"
            })
            : "Data não definida";
    }

    function createElement(tag, className, content) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (content !== undefined) {
            element.textContent = String(content);
        }

        return element;
    }

    function showResults(title, description) {
        resultsTitle.textContent = title;
        resultsDescription.textContent = description;
        resultsContent.replaceChildren();

        resultsArea.hidden = false;
        resultsArea.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function addSection(title) {
        const section = createElement("div", "ordo-ai-section");
        section.appendChild(
            createElement("h3", "ordo-ai-section-title", title)
        );

        resultsContent.appendChild(section);

        return section;
    }

    function addItem(container, title, description, tag) {
        const item = createElement("article", "ordo-ai-result-item");

        const information = createElement("div", "ordo-ai-result-info");

        information.appendChild(
            createElement("strong", "", title)
        );

        if (description) {
            information.appendChild(
                createElement("p", "", description)
            );
        }

        item.appendChild(information);

        if (tag) {
            item.appendChild(
                createElement("span", "ordo-ai-result-tag", tag)
            );
        }

        container.appendChild(item);
    }

    // =====================================
    // ACESSO AOS DADOS
    // =====================================

    function getStudentData() {
        return {
            tasks: Array.isArray(tasks) ? [...tasks] : [],
            events: Array.isArray(events) ? [...events] : [],
            grades: Array.isArray(grades) ? [...grades] : [],
            goals: Array.isArray(goals) ? [...goals] : [],
            lessons: Array.isArray(lessons) ? [...lessons] : [],
            studySessions: Array.isArray(studySessions)
                ? [...studySessions]
                : []
        };
    }

    // =====================================
    // SISTEMA DE PRIORIDADES
    // =====================================

    function calculateTaskPriority(task) {
        let score = 0;

        const priorityScores = {
            "Alta": 30,
            "Média": 20,
            "Baixa": 10
        };

        score += priorityScores[task.priority] || 10;

        const remainingDays = daysUntil(task.date);

        if (remainingDays !== null) {
            if (remainingDays < 0) score += 40;
            else if (remainingDays === 0) score += 35;
            else if (remainingDays <= 2) score += 30;
            else if (remainingDays <= 5) score += 20;
            else if (remainingDays <= 10) score += 10;
        }

        return score;
    }

    function getPrioritizedTasks(data) {
        return data.tasks
            .filter(task => !task.completed)
            .map(task => ({
                ...task,
                aiScore: calculateTaskPriority(task)
            }))
            .sort((a, b) => b.aiScore - a.aiScore);
    }

    // =====================================
    // 1. DEFINIR PRIORIDADES
    // =====================================

    function analyzePriorities() {
        const data = getStudentData();

        const prioritizedTasks = getPrioritizedTasks(data);

        const upcomingEvents = data.events
            .filter(event => {
                const remainingDays = daysUntil(event.date);

                return remainingDays !== null &&
                    remainingDays >= 0 &&
                    remainingDays <= 14;
            })
            .sort((a, b) => a.date.localeCompare(b.date));

        showResults(
            "As tuas prioridades",
            "Análise das tarefas pendentes e dos próximos compromissos."
        );

        const taskSection = addSection("Tarefas a priorizar");

        if (prioritizedTasks.length === 0) {
            taskSection.appendChild(
                createElement("p", "ordo-ai-empty", "Não tens tarefas pendentes.")
            );
        } else {
            prioritizedTasks.slice(0, 8).forEach(task => {
                const remainingDays = daysUntil(task.date);

                let deadline = "Sem prazo definido";

                if (remainingDays !== null) {
                    if (remainingDays < 0) deadline = "Prazo ultrapassado";
                    else if (remainingDays === 0) deadline = "Prazo hoje";
                    else deadline = `Faltam ${remainingDays} dias`;
                }

                addItem(
                    taskSection,
                    task.name,
                    `${deadline} · Prioridade original: ${task.priority}`,
                    task.priority
                );
            });
        }

        const eventSection = addSection("Próximos compromissos");

        if (upcomingEvents.length === 0) {
            eventSection.appendChild(
                createElement("p", "ordo-ai-empty", "Não existem eventos nos próximos 14 dias.")
            );
        } else {
            upcomingEvents.slice(0, 6).forEach(event => {
                addItem(
                    eventSection,
                    event.name,
                    `${event.type} · ${formatDate(event.date)}`,
                    "Evento"
                );
            });
        }
    }

    // =====================================
    // 2. ANÁLISE DAS CLASSIFICAÇÕES
    // =====================================

    function analyzeGrades() {
        const data = getStudentData();

        const subjects = {};

        data.grades.forEach(grade => {
            const name = String(grade.name || "").trim();

            const value = Number(grade.grade);
            const weight = Number(grade.weight);

            if (
                !name ||
                !Number.isFinite(value) ||
                !Number.isFinite(weight) ||
                weight <= 0
            ) {
                return;
            }

            const key = name.toLocaleLowerCase("pt-PT");

            if (!subjects[key]) {
                subjects[key] = {
                    name,
                    total: 0,
                    weights: 0,
                    count: 0
                };
            }

            subjects[key].total += value * weight;
            subjects[key].weights += weight;
            subjects[key].count++;
        });

        const analysis = Object.values(subjects)
            .map(subject => ({
                ...subject,
                average: subject.total / subject.weights
            }))
            .sort((a, b) => a.average - b.average);

        showResults(
            "Análise académica",
            "Uma visão geral das tuas classificações registadas no ORDO."
        );

        const section = addSection("Médias por disciplina");

        if (analysis.length === 0) {
            section.appendChild(
                createElement("p", "ordo-ai-empty", "Ainda não existem classificações suficientes para analisar.")
            );

            return;
        }

        analysis.forEach(subject => {
            const average = subject.average.toFixed(1);

            let interpretation = "Acompanhamento regular";

            if (subject.average < 10) {
                interpretation = "Necessita de atenção";
            } else if (subject.average < 14) {
                interpretation = "Pode melhorar";
            } else if (subject.average >= 17) {
                interpretation = "Desempenho muito positivo";
            }

            addItem(
                section,
                subject.name,
                `${average}/20 · ${subject.count} classificação(ões)`,
                interpretation
            );
        });

        const overallSection = addSection("Visão geral");

        const totalWeight = analysis.reduce(
            (sum, subject) => sum + subject.weights,
            0
        );

        const weightedTotal = analysis.reduce(
            (sum, subject) => sum + subject.total,
            0
        );

        const overallAverage = weightedTotal / totalWeight;

        addItem(
            overallSection,
            `Média ponderada registada: ${overallAverage.toFixed(2)}/20`,
            "Calculada a partir das classificações e ponderações disponíveis.",
            "Média geral"
        );
    }

    
    // =====================================
    // 3. PLANEAMENTO SEMANAL INTELIGENTE
    // =====================================

    function localDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function getWeekEvents(data) {
        const start = today();
        const end = addDays(start, 7);

        return data.events
            .filter(event => {
                const date = parseDate(event.date);
                return date && date >= start && date < end;
            })
            .sort((a, b) => a.date.localeCompare(b.date));
    }

    // Distribui tarefas sem alterar os dados originais.
    function buildWeeklyTaskPlan(data) {
        const start = today();

        const days = Array.from(
            { length: 7 },
            (_, index) => addDays(start, index)
        );

        const tasksByDay = new Map();

        days.forEach(day => {
            tasksByDay.set(localDateKey(day), []);
        });

        const pendingTasks = getPrioritizedTasks(data);
        const laterTasks = [];

        pendingTasks.forEach(task => {
            const remainingDays = daysUntil(task.date);
            let targetIndex = null;

            if (remainingDays !== null && remainingDays < 0) {
                // Tarefas com prazo ultrapassado: atenção imediata.
                targetIndex = 0;
            } else if (remainingDays !== null && remainingDays <= 6) {
                // Tentar terminar um dia antes do prazo.
                targetIndex = Math.max(0, remainingDays - 1);
            } else if (remainingDays !== null) {
                // Prazos fora desta semana.
                laterTasks.push(task);
                return;
            } else {
                // Sem prazo: distribuir pelo dia menos ocupado.
                let lowestLoad = Infinity;

                days.forEach((day, index) => {
                    const load = tasksByDay.get(localDateKey(day)).length;

                    if (load < lowestLoad) {
                        lowestLoad = load;
                        targetIndex = index;
                    }
                });
            }

            const targetDay = days[targetIndex];
            tasksByDay.get(localDateKey(targetDay)).push(task);
        });

        return {
            days,
            tasksByDay,
            laterTasks
        };
    }

    function analyzeWeek() {
        const data = getStudentData();

        const plan = buildWeeklyTaskPlan(data);
        const upcomingEvents = getWeekEvents(data);

        const dayNames = [
            "Segunda-feira",
            "Terça-feira",
            "Quarta-feira",
            "Quinta-feira",
            "Sexta-feira",
            "Sábado",
            "Domingo"
        ];

        showResults(
            "Planeamento da tua semana",
            "Uma proposta de distribuição das tarefas, aulas e compromissos pelos próximos sete dias. Esta proposta não altera os teus dados."
        );

        // RESUMO DA SEMANA

        const totalPending = data.tasks.filter(
            task => !task.completed
        ).length;

        const summary = addSection("Resumo da semana");

        addItem(
            summary,
            `${totalPending} tarefas pendentes`,
            `${upcomingEvents.length} compromissos registados nos próximos sete dias.`,
            "Visão geral"
        );

        // PLANO DIÁRIO

        plan.days.forEach(day => {
            const key = localDateKey(day);
            const dayName = dayNames[(day.getDay() + 6) % 7];

            const dayTasks = plan.tasksByDay.get(key) || [];

            const dayEvents = upcomingEvents.filter(
                event => event.date === key
            );

            const normalizeDayName = value => {
                return String(value || "")
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase()
                    .replace(/[-\s]?feira$/, "")
                    .trim();
            };

            const dayLessons = data.lessons.filter(
                lesson =>
                    normalizeDayName(lesson.day) ===
                    normalizeDayName(dayName)
            ).sort((a, b) => a.start.localeCompare(b.start));

            const section = addSection(
                `${dayName} · ${formatDate(key)}`
            );

            let hasActivities = false;

            if (dayEvents.length > 0) {
                hasActivities = true;

                section.appendChild(
                    createElement("h4", "ordo-ai-subsection-title", "Compromissos")
                );

                dayEvents.forEach(event => {
                    addItem(
                        section,
                        event.name,
                        event.type,
                        "Evento"
                    );
                });
            }

            if (dayLessons.length > 0) {
                hasActivities = true;

                section.appendChild(
                    createElement("h4", "ordo-ai-subsection-title", "Aulas")
                );

                dayLessons.forEach(lesson => {
                    addItem(
                        section,
                        lesson.subject,
                        `${lesson.start}–${lesson.end}${lesson.room ? ` · ${lesson.room}` : ""}`,
                        "Aula"
                    );
                });
            }

            if (dayTasks.length > 0) {
                hasActivities = true;

                section.appendChild(
                    createElement("h4", "ordo-ai-subsection-title", "Tarefas recomendadas")
                );

                dayTasks.forEach(task => {
                    const remainingDays = daysUntil(task.date);

                    let deadline = "Sem prazo definido";

                    if (remainingDays !== null) {
                        if (remainingDays < 0) {
                            deadline = "Prazo ultrapassado";
                        } else if (remainingDays === 0) {
                            deadline = "Prazo hoje";
                        } else {
                            deadline = `Prazo daqui a ${remainingDays} dias`;
                        }
                    }

                    addItem(
                        section,
                        task.name,
                        `${deadline} · Prioridade: ${task.priority}`,
                        "Tarefa"
                    );
                });
            }

            if (!hasActivities) {
                section.appendChild(
                    createElement(
                        "p",
                        "ordo-ai-empty",
                        "Sem tarefas, aulas ou compromissos registados."
                    )
                );
            }
        });

        // TAREFAS FORA DA SEMANA

        if (plan.laterTasks.length > 0) {
            const laterSection = addSection(
                "Tarefas para semanas seguintes"
            );

            plan.laterTasks.slice(0, 8).forEach(task => {
                addItem(
                    laterSection,
                    task.name,
                    `Prazo: ${formatDate(task.date)} · Prioridade: ${task.priority}`,
                    "Mais tarde"
                );
            });
        }

        // HISTÓRICO DE ESTUDO

        const studySection = addSection(
            "Histórico recente de estudo"
        );

        const startDate = addDays(today(), -7);
        const endDate = addDays(today(), 1);

        const recentSessions = data.studySessions.filter(session => {
            const sessionDate = new Date(session.date);

            return !Number.isNaN(sessionDate.getTime()) &&
                sessionDate >= startDate &&
                sessionDate < endDate;
        });

        if (recentSessions.length === 0) {
            studySection.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    "Ainda não tens sessões de estudo recentes."
                )
            );
        } else {
            const totalMinutes = recentSessions.reduce(
                (total, session) => {
                    return total + Number(session.duration || 0);
                },
                0
            ) / 60;

            addItem(
                studySection,
                `${totalMinutes.toFixed(0)} minutos de estudo`,
                `${recentSessions.length} sessões registadas nos últimos sete dias.`,
                "Histórico"
            );
        }

        // NOTA SOBRE A PROPOSTA

        const note = createElement(
            "p",
            "ordo-ai-empty",
            "Esta distribuição é uma sugestão baseada nos prazos e prioridades registados. Ainda não considera a duração de cada tarefa nem os horários específicos dos eventos."
        );

        resultsContent.appendChild(note);
    }


    // =====================================
    // 4. APOIO INTELIGENTE AO ESTUDO
    // =====================================

    function analyzeStudy() {
        const data = getStudentData();
        const subjects = {};

        // Analisar classificações por disciplina
        data.grades.forEach(grade => {
            const name = String(grade.name || "").trim();
            const value = Number(grade.grade);
            const weight = Number(grade.weight);

            if (
                !name ||
                !Number.isFinite(value) ||
                value < 0 ||
                value > 20 ||
                !Number.isFinite(weight) ||
                weight <= 0
            ) {
                return;
            }

            const key = name.toLocaleLowerCase("pt-PT");

            if (!subjects[key]) {
                subjects[key] = {
                    name,
                    total: 0,
                    weights: 0,
                    count: 0,
                    studyMinutes: 0
                };
            }

            subjects[key].total += value * weight;
            subjects[key].weights += weight;
            subjects[key].count++;
        });

        // Contabilizar sessões de estudo dos últimos sete dias
        const now = new Date();
        const sevenDaysAgo = new Date(
            now.getTime() - 7 * 86400000
        );

        data.studySessions.forEach(session => {
            const sessionDate = new Date(session.date);

            if (
                Number.isNaN(sessionDate.getTime()) ||
                sessionDate < sevenDaysAgo ||
                sessionDate > now
            ) {
                return;
            }

            const key = String(session.subject || "")
                .trim()
                .toLocaleLowerCase("pt-PT");

            if (subjects[key]) {
                subjects[key].studyMinutes +=
                    Number(session.duration || 0) / 60;
            }
        });

        const analysis = Object.values(subjects)
            .map(subject => ({
                ...subject,
                average: subject.total / subject.weights
            }))
            .sort((a, b) => a.average - b.average);

        showResults(
            "O teu apoio ao estudo",
            "Sugestões de estudo baseadas nas classificações, no histórico e nas tarefas registadas."
        );

        // RECOMENDAÇÕES POR DISCIPLINA

        const studySection = addSection(
            "Disciplinas a acompanhar"
        );

        if (analysis.length === 0) {
            studySection.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    "Ainda não existem classificações suficientes para criar recomendações personalizadas. Regista algumas classificações para começares."
                )
            );
        } else {
            analysis.slice(0, 6).forEach(subject => {
                let recommendation;
                let tag;

                if (subject.average < 10) {
                    recommendation = "Rever os conteúdos fundamentais e esclarecer dúvidas.";
                    tag = "Atenção prioritária";
                } else if (subject.average < 14) {
                    recommendation = "Consolidar a matéria e praticar exercícios.";
                    tag = "Consolidar";
                } else if (subject.average < 17) {
                    recommendation = "Continuar a praticar e rever os conteúdos.";
                    tag = "Prática regular";
                } else {
                    recommendation = "Manter a preparação e aprofundar os conteúdos.";
                    tag = "Manter";
                }

                const studyTime = Math.round(
                    subject.studyMinutes
                );

                const history = studyTime > 0
                    ? `${studyTime} minutos de estudo nos últimos sete dias`
                    : "Sem sessões de estudo registadas nos últimos sete dias";

                addItem(
                    studySection,
                    subject.name,
                    `${subject.average.toFixed(1)}/20 · ${history}. ${recommendation}`,
                    tag
                );
            });
        }

        // TAREFAS QUE PODEM INFLUENCIAR O ESTUDO

        const taskSection = addSection(
            "Tarefas a ter em conta"
        );

        const pendingTasks = getPrioritizedTasks(data);

        if (pendingTasks.length === 0) {
            taskSection.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    "Não tens tarefas pendentes registadas."
                )
            );
        } else {
            pendingTasks.slice(0, 5).forEach(task => {
                const deadline = task.date
                    ? formatDate(task.date)
                    : "Sem prazo definido";

                addItem(
                    taskSection,
                    task.name,
                    `Prazo: ${deadline} · Prioridade: ${task.priority}`,
                    "Tarefa pendente"
                );
            });
        }

        // SUGESTÃO DE ORGANIZAÇÃO

        const suggestionSection = addSection(
            "Como organizar a próxima sessão"
        );

        if (analysis.length > 0) {
            const focusSubject = analysis[0];

            addItem(
                suggestionSection,
                `Começar por ${focusSubject.name}`,
                "Experimenta uma sessão de 25 minutos: revê a matéria, identifica as dúvidas e termina com alguns exercícios.",
                "Sugestão"
            );
        } else {
            addItem(
                suggestionSection,
                "Escolher uma disciplina",
                "Começa por rever um conteúdo recente e regista as tuas dúvidas antes de fazer exercícios.",
                "Sugestão"
            );
        }

        resultsContent.appendChild(
            createElement(
                "p",
                "ordo-ai-empty",
                "Estas recomendações são orientações baseadas nos dados registados, não uma avaliação definitiva das tuas capacidades. Podes adaptá-las à tua disponibilidade."
            )
        );
    }



    // =====================================
    // 5. DISPONIBILIDADE DE ESTUDO
    // =====================================

    const availabilityDays = document.querySelectorAll(
        ".ordo-ai-availability-day"
    );

    const saveAvailabilityButton = document.getElementById(
        "save-study-availability"
    );

    const availabilityMessage = document.getElementById(
        "study-availability-message"
    );

    let savedAvailabilityRecords = [];

    function setAvailabilityMessage(message, isError = false) {
        if (!availabilityMessage) return;

        availabilityMessage.textContent = message;
        availabilityMessage.style.color = isError
            ? "#e58b82"
            : "var(--ai-muted)";
    }

    function createAvailabilityPeriod(start = "", end = "", id = "") {
        const period = document.createElement("div");
        period.className = "availability-period";
        period.dataset.recordId = id;

        const startInput = document.createElement("input");
        startInput.type = "time";
        startInput.className = "availability-start";
        startInput.value = start;
        startInput.setAttribute("aria-label", "Hora de início");

        const separator = document.createElement("span");
        separator.textContent = "até";

        const endInput = document.createElement("input");
        endInput.type = "time";
        endInput.className = "availability-end";
        endInput.value = end;
        endInput.setAttribute("aria-label", "Hora de fim");

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "availability-remove-period";
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", "Remover período");

        removeButton.addEventListener("click", () => {
            period.remove();
        });

        period.append(
            startInput,
            separator,
            endInput,
            removeButton
        );

        return period;
    }

    function updateAvailabilityDayState(dayElement) {
        const enabled = dayElement.querySelector(
            ".availability-enabled"
        ).checked;

        dayElement.querySelectorAll(
            ".availability-start, .availability-end"
        ).forEach(input => {
            input.disabled = !enabled;
        });

        dayElement.querySelector(
            ".availability-add-period"
        ).disabled = !enabled;

        dayElement.style.opacity = enabled ? "1" : "0.65";
    }

    function initializeAvailabilityControls() {
        availabilityDays.forEach(dayElement => {
            const checkbox = dayElement.querySelector(
                ".availability-enabled"
            );

            const periodsContainer = dayElement.querySelector(
                ".availability-periods"
            );

            const addButton = dayElement.querySelector(
                ".availability-add-period"
            );

            // Preparar o período inicial
            const initialPeriod = periodsContainer.querySelector(
                ".availability-period"
            );

            if (initialPeriod && !initialPeriod.dataset.initialized) {
                const start = initialPeriod.querySelector(
                    ".availability-start"
                );

                const end = initialPeriod.querySelector(
                    ".availability-end"
                );

                const replacement = createAvailabilityPeriod(
                    start.value,
                    end.value
                );

                initialPeriod.replaceWith(replacement);
            }

            checkbox.addEventListener("change", () => {
                updateAvailabilityDayState(dayElement);
            });

            addButton.addEventListener("click", () => {
                periodsContainer.appendChild(
                    createAvailabilityPeriod()
                );
            });

            updateAvailabilityDayState(dayElement);
        });
    }

    async function loadStudyAvailability() {
        try {
            const { data, error } = await supabaseClient
                .from("study_availability")
                .select("id, day_of_week, start_time, end_time")
                .order("day_of_week", { ascending: true })
                .order("start_time", { ascending: true });

            if (error) throw error;

            savedAvailabilityRecords = data || [];

            availabilityDays.forEach(dayElement => {
                const dayNumber = Number(
                    dayElement.dataset.availabilityDay
                );

                const checkbox = dayElement.querySelector(
                    ".availability-enabled"
                );

                const periodsContainer = dayElement.querySelector(
                    ".availability-periods"
                );

                const records = savedAvailabilityRecords.filter(
                    record => record.day_of_week === dayNumber
                );

                periodsContainer.replaceChildren();

                checkbox.checked = records.length > 0;

                if (records.length > 0) {
                    records.forEach(record => {
                        periodsContainer.appendChild(
                            createAvailabilityPeriod(
                                String(record.start_time).slice(0, 5),
                                String(record.end_time).slice(0, 5),
                                record.id
                            )
                        );
                    });
                } else {
                    periodsContainer.appendChild(
                        createAvailabilityPeriod()
                    );
                }

                updateAvailabilityDayState(dayElement);
            });

            setAvailabilityMessage(
                "Disponibilidade sincronizada com a tua conta."
            );

        } catch (error) {
            console.error(
                "ORDO AI: erro ao carregar disponibilidade:",
                error
            );

            setAvailabilityMessage(
                "Não foi possível carregar a disponibilidade.",
                true
            );
        }
    }

    function collectAvailability() {
        const records = [];

        for (const dayElement of availabilityDays) {
            const enabled = dayElement.querySelector(
                ".availability-enabled"
            ).checked;

            if (!enabled) continue;

            const dayNumber = Number(
                dayElement.dataset.availabilityDay
            );

            const periods = Array.from(
                dayElement.querySelectorAll(".availability-period")
            ).map(period => ({
                element: period,
                id: period.dataset.recordId || "",
                start: period.querySelector(
                    ".availability-start"
                ).value,
                end: period.querySelector(
                    ".availability-end"
                ).value
            }));

            if (periods.length === 0) {
                throw new Error(
                    "Adiciona pelo menos um horário aos dias selecionados."
                );
            }

            for (const period of periods) {
                if (!period.start || !period.end) {
                    throw new Error(
                        "Preenche o início e o fim de todos os períodos."
                    );
                }

                if (period.start >= period.end) {
                    throw new Error(
                        "A hora de fim deve ser posterior à hora de início."
                    );
                }
            }

            const sortedPeriods = [...periods].sort(
                (a, b) => a.start.localeCompare(b.start)
            );

            for (let i = 1; i < sortedPeriods.length; i++) {
                if (
                    sortedPeriods[i].start <
                    sortedPeriods[i - 1].end
                ) {
                    throw new Error(
                        "Existem períodos sobrepostos no mesmo dia."
                    );
                }
            }

            periods.forEach(period => {
                records.push({
                    id: period.id,
                    day_of_week: dayNumber,
                    start_time: period.start,
                    end_time: period.end
                });
            });
        }

        return records;
    }

    async function saveStudyAvailability() {
        if (!saveAvailabilityButton) return;

        saveAvailabilityButton.disabled = true;
        setAvailabilityMessage("A guardar disponibilidade...");

        try {
            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!userData.user) {
                throw new Error(
                    "Tens de iniciar sessão para guardar a disponibilidade."
                );
            }

            const records = collectAvailability();

            const currentIds = new Set(
                records.filter(record => record.id)
                    .map(record => record.id)
            );

            // Atualizar períodos que já existem
            for (const record of records) {
                const values = {
                    day_of_week: record.day_of_week,
                    start_time: record.start_time,
                    end_time: record.end_time
                };

                if (record.id) {
                    const { error } = await supabaseClient
                        .from("study_availability")
                        .update(values)
                        .eq("id", record.id);

                    if (error) throw error;
                } else {
                    // O user_id é preenchido pelo DEFAULT auth.uid()
                    // e protegido pela política RLS.
                    const { data, error } = await supabaseClient
                        .from("study_availability")
                        .insert(values)
                        .select("id")
                        .single();

                    if (error) throw error;

                    record.id = data.id;
                    currentIds.add(data.id);
                }
            }

            // Remover períodos que já não estão selecionados
            const removedIds = savedAvailabilityRecords
                .filter(record => !currentIds.has(record.id))
                .map(record => record.id);

            if (removedIds.length > 0) {
                const { error } = await supabaseClient
                    .from("study_availability")
                    .delete()
                    .in("id", removedIds);

                if (error) throw error;
            }

            await loadStudyAvailability();

            setAvailabilityMessage(
                "A tua disponibilidade foi guardada com sucesso."
            );

        } catch (error) {
            console.error(
                "ORDO AI: erro ao guardar disponibilidade:",
                error
            );

            setAvailabilityMessage(
                error.message || "Não foi possível guardar as alterações.",
                true
            );

        } finally {
            saveAvailabilityButton.disabled = false;
        }
    }

    if (availabilityDays.length > 0 && saveAvailabilityButton) {
        initializeAvailabilityControls();

        saveAvailabilityButton.addEventListener(
            "click",
            saveStudyAvailability
        );

        loadStudyAvailability();
    }


    // =====================================
    // 6. GERADOR DE PLANO PERSONALIZADO — V1.3
    // =====================================

    let proposedStudyPlan = [];
    let isSavingStudyPlan = false;

    function timeToMinutes(value) {
        if (!/^\d{2}:\d{2}$/.test(String(value || ""))) return null;
        const [hours, minutes] = value.split(":").map(Number);
        return hours * 60 + minutes;
    }

    function minutesToTime(value) {
        const hours = Math.floor(value / 60);
        const minutes = value % 60;
        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    function getSubjectPriorities(data) {
        const grouped = new Map();

        data.grades.forEach(grade => {
            const name = String(grade.name || "").trim();
            const value = Number(grade.grade);
            const weight = Number(grade.weight);
            if (!name || !Number.isFinite(value) || value < 0 || value > 20 || !Number.isFinite(weight) || weight <= 0) return;

            const key = name.toLocaleLowerCase("pt-PT");
            if (!grouped.has(key)) grouped.set(key, { name, total: 0, weight: 0 });
            const item = grouped.get(key);
            item.total += value * weight;
            item.weight += weight;
        });

        return Array.from(grouped.values())
            .map(item => ({ name: item.name, average: item.total / item.weight }))
            .sort((a, b) => a.average - b.average);
    }

    function getLessonIntervalsForDate(lessonsForDay) {
        return lessonsForDay
            .map(lesson => ({ start: timeToMinutes(lesson.start), end: timeToMinutes(lesson.end) }))
            .filter(item => item.start !== null && item.end !== null && item.end > item.start)
            .sort((a, b) => a.start - b.start);
    }

    function subtractBusyIntervals(start, end, busyIntervals) {
        let free = [{ start, end }];

        busyIntervals.forEach(busy => {
            const next = [];
            free.forEach(slot => {
                if (busy.end <= slot.start || busy.start >= slot.end) {
                    next.push(slot);
                    return;
                }
                if (busy.start > slot.start) next.push({ start: slot.start, end: busy.start });
                if (busy.end < slot.end) next.push({ start: busy.end, end: slot.end });
            });
            free = next;
        });

        return free;
    }

    function getPreferredPlanSettings() {
        const durationSelect = document.getElementById("preferred-study-duration");
        const breakSelect = document.getElementById("preferred-study-break");
        return {
            duration: Math.max(5, Math.min(240, Number(durationSelect?.value) || 45)),
            breakMinutes: Math.max(0, Number(breakSelect?.value) || 10)
        };
    }

    function choosePlanSubject(subjects, index) {
        if (!subjects.length) return "Estudo geral";
        return subjects[index % subjects.length].name;
    }

    function createPersonalizedStudyPlan() {
        const data = getStudentData();
        const settings = getPreferredPlanSettings();
        const subjects = getSubjectPriorities(data);
        const plan = [];
        const dayLabels = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
        const normalizeDay = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-\s]?feira$/, "").trim();

        const eventsByDate = new Set(data.events.map(event => event.date).filter(Boolean));
        const todayDate = today();
        let subjectIndex = 0;

        for (let offset = 0; offset < 7; offset++) {
            const date = addDays(todayDate, offset);
            const dateKey = localDateKey(date);
            const dayNumber = date.getDay();

            // Os eventos existentes só guardam a data, não a hora.
            // Para evitar conflitos, não agendamos sessões nesses dias.
            if (eventsByDate.has(dateKey)) continue;

            const availability = savedAvailabilityRecords
                .filter(record => Number(record.day_of_week) === dayNumber)
                .map(record => ({ start: timeToMinutes(String(record.start_time).slice(0, 5)), end: timeToMinutes(String(record.end_time).slice(0, 5)) }))
                .filter(slot => slot.start !== null && slot.end !== null && slot.end > slot.start)
                .sort((a, b) => a.start - b.start);

            if (!availability.length) continue;

            const dayName = dayLabels[dayNumber];
            const lessonsForDay = data.lessons.filter(lesson => normalizeDay(lesson.day) === normalizeDay(dayName));
            const lessonIntervals = getLessonIntervalsForDate(lessonsForDay);
            let sessionsToday = 0;

            for (const availableSlot of availability) {
                const freeSlots = subtractBusyIntervals(availableSlot.start, availableSlot.end, lessonIntervals);

                for (const freeSlot of freeSlots) {
                    let cursor = freeSlot.start;
                    while (cursor + settings.duration <= freeSlot.end && sessionsToday < 2) {
                        plan.push({
                            subject: choosePlanSubject(subjects, subjectIndex),
                            session_date: dateKey,
                            start_time: minutesToTime(cursor),
                            duration_minutes: settings.duration,
                            notes: subjects.length
                                ? `Sessão sugerida com prioridade às disciplinas com média mais baixa (${subjects[subjectIndex % subjects.length].average.toFixed(1)}/20).`
                                : "Sessão geral de revisão; ainda não existem classificações suficientes para personalizar a disciplina."
                        });
                        subjectIndex++;
                        sessionsToday++;
                        cursor += settings.duration + settings.breakMinutes;
                    }
                    if (sessionsToday >= 2) break;
                }
                if (sessionsToday >= 2) break;
            }
        }

        return plan;
    }

    function renderEditableStudyPlan(plan) {
        const section = addSection("Plano de estudo proposto");
        const intro = createElement("p", "ordo-ai-empty", "Revê as sessões sugeridas. Podes alterar a disciplina, a data, a hora e a duração, ou remover sessões. Nada será guardado sem a tua aprovação.");
        section.appendChild(intro);

        const list = createElement("div", "ordo-ai-plan-editor");
        plan.forEach((session, index) => {
            const card = createElement("article", "ordo-ai-result-item ordo-ai-plan-session");
            const fields = createElement("div", "ordo-ai-plan-fields");

            const subjectLabel = createElement("label", "ordo-ai-plan-field", "Disciplina");
            const subjectInput = createElement("input", "ordo-ai-plan-subject");
            subjectInput.type = "text";
            subjectInput.maxLength = 80;
            subjectInput.value = session.subject;
            subjectLabel.appendChild(subjectInput);

            const dateLabel = createElement("label", "ordo-ai-plan-field", "Data");
            const dateInput = createElement("input", "ordo-ai-plan-date");
            dateInput.type = "date";
            dateInput.min = localDateKey(today());
            dateInput.value = session.session_date;
            dateLabel.appendChild(dateInput);

            const timeLabel = createElement("label", "ordo-ai-plan-field", "Início");
            const timeInput = createElement("input", "ordo-ai-plan-time");
            timeInput.type = "time";
            timeInput.value = session.start_time;
            timeLabel.appendChild(timeInput);

            const durationLabel = createElement("label", "ordo-ai-plan-field", "Duração");
            const durationInput = document.createElement("select");
            durationInput.className = "ordo-ai-plan-duration";
            [25, 45, 60, 90, 120].forEach(value => {
                const option = document.createElement("option");
                option.value = String(value);
                option.textContent = `${value} minutos`;
                durationInput.appendChild(option);
            });
            durationInput.value = String(session.duration_minutes);
            durationLabel.appendChild(durationInput);

            const removeButton = createElement("button", "ordo-ai-plan-remove", "Remover sessão");
            removeButton.type = "button";
            removeButton.addEventListener("click", () => {
                proposedStudyPlan.splice(index, 1);
                renderStudyPlanEditorAgain();
            });

            fields.append(subjectLabel, dateLabel, timeLabel, durationLabel);
            card.append(fields, removeButton);
            list.appendChild(card);
        });
        section.appendChild(list);

        const actions = createElement("div", "ordo-ai-plan-actions");
        const saveButton = createElement("button", "ordo-ai-plan-save", "Aprovar e guardar plano");
        saveButton.type = "button";
        saveButton.addEventListener("click", saveProposedStudyPlan);
        const regenerateButton = createElement("button", "ordo-ai-plan-regenerate", "Gerar novamente");
        regenerateButton.type = "button";
        regenerateButton.addEventListener("click", generatePersonalizedStudyPlan);
        actions.append(saveButton, regenerateButton);
        section.appendChild(actions);
    }

    function renderStudyPlanEditorAgain() {
        resultsContent.replaceChildren();
        if (!proposedStudyPlan.length) {
            const section = addSection("Plano de estudo");
            section.appendChild(createElement("p", "ordo-ai-empty", "Removeste todas as sessões. Podes gerar um novo plano quando quiseres."));
            const regenerate = createElement("button", "ordo-ai-plan-regenerate", "Gerar novo plano");
            regenerate.type = "button";
            regenerate.addEventListener("click", generatePersonalizedStudyPlan);
            section.appendChild(regenerate);
            return;
        }
        renderEditableStudyPlan(proposedStudyPlan);
    }

    function readEditedStudyPlan() {
        const cards = Array.from(resultsContent.querySelectorAll(".ordo-ai-plan-session"));
        return cards.map(card => ({
            subject: card.querySelector(".ordo-ai-plan-subject").value.trim(),
            session_date: card.querySelector(".ordo-ai-plan-date").value,
            start_time: card.querySelector(".ordo-ai-plan-time").value,
            duration_minutes: Number(card.querySelector(".ordo-ai-plan-duration").value),
            notes: "Plano de estudo aprovado pelo aluno."
        }));
    }

    function validateEditedStudyPlan(plan) {
        if (!plan.length) throw new Error("O plano não contém sessões para guardar.");
        const todayKey = localDateKey(today());
        const grouped = new Map();

        plan.forEach(session => {
            if (!session.subject) throw new Error("Indica uma disciplina em todas as sessões.");
            if (!session.session_date || session.session_date < todayKey) throw new Error("Escolhe uma data válida, igual ou posterior a hoje.");
            const start = timeToMinutes(session.start_time);
            const duration = Number(session.duration_minutes);
            if (start === null || !Number.isFinite(duration) || duration < 5 || duration > 240) throw new Error("Verifica as horas e a duração das sessões.");
            const key = session.session_date;
            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key).push({ start, end: start + duration });
        });

        for (const intervals of grouped.values()) {
            intervals.sort((a, b) => a.start - b.start);
            for (let index = 1; index < intervals.length; index++) {
                if (intervals[index].start < intervals[index - 1].end) {
                    throw new Error("Existem sessões sobrepostas no mesmo dia. Ajusta os horários antes de guardar.");
                }
            }
        }
    }

    async function saveProposedStudyPlan(event) {
        if (isSavingStudyPlan) return;
        const button = event.currentTarget;
        isSavingStudyPlan = true;
        button.disabled = true;
        button.textContent = "A guardar...";

        try {
            const { data: userData, error: userError } = await supabaseClient.auth.getUser();
            if (userError) throw userError;
            if (!userData.user) throw new Error("Tens de iniciar sessão para guardar o plano.");

            const editedPlan = readEditedStudyPlan();
            validateEditedStudyPlan(editedPlan);

            const payload = editedPlan.map(session => ({
                subject: session.subject,
                session_date: session.session_date,
                start_time: session.start_time,
                duration_minutes: session.duration_minutes,
                status: "planned",
                notes: session.notes
            }));

            const { error } = await supabaseClient.from("study_plans").insert(payload);
            if (error) throw error;

            proposedStudyPlan = [];
            showResults("Plano guardado", "As sessões foram adicionadas ao teu plano de estudo.");
            const section = addSection("Plano aprovado");
            addItem(section, `${editedPlan.length} sessões guardadas`, "Podes consultar e acompanhar estas sessões no teu plano de estudo.", "Guardado");
        } catch (error) {
            console.error("ORDO AI: erro ao guardar plano de estudo:", error);
            showResults("Não foi possível guardar o plano", error.message || "Verifica a ligação ao Supabase e tenta novamente.");
            button.disabled = false;
            button.textContent = "Aprovar e guardar plano";
        } finally {
            isSavingStudyPlan = false;
        }
    }

    async function generatePersonalizedStudyPlan() {
        showResults("A preparar o teu plano", "A analisar a disponibilidade, as aulas, os compromissos e as classificações registadas.");
        const loadingSection = addSection("A analisar os teus dados");
        loadingSection.appendChild(createElement("p", "ordo-ai-empty", "A criar uma proposta para os próximos sete dias..."));

        try {
            const { data, error } = await supabaseClient
                .from("study_availability")
                .select("id, day_of_week, start_time, end_time")
                .order("day_of_week", { ascending: true })
                .order("start_time", { ascending: true });
            if (error) throw error;
            savedAvailabilityRecords = data || [];

            if (!savedAvailabilityRecords.length) {
                showResults("Ainda não tens disponibilidade", "Guarda primeiro os dias e horários em que podes estudar.");
                const section = addSection("O que falta fazer");
                addItem(section, "Definir disponibilidade", "Seleciona pelo menos um dia e um intervalo horário na secção 'A minha disponibilidade'.", "Passo necessário");
                return;
            }

            proposedStudyPlan = createPersonalizedStudyPlan();
            showResults("O teu plano de estudo", "Proposta personalizada para os próximos sete dias. Podes editar tudo antes de aprovar.");

            if (!proposedStudyPlan.length) {
                const section = addSection("Não foram encontrados horários suficientes");
                section.appendChild(createElement("p", "ordo-ai-empty", "Não encontrei períodos livres com a duração escolhida. Experimenta reduzir a duração das sessões ou rever a tua disponibilidade."));
                return;
            }

            const summary = addSection("Critérios utilizados");
            addItem(summary, "Disponibilidade guardada", `${savedAvailabilityRecords.length} período(s) semanal(is) analisado(s).`, "Disponibilidade");
            addItem(summary, "Aulas e compromissos", "As aulas foram excluídas dos períodos livres. Nos dias com eventos, não foram propostas sessões porque os eventos não têm hora registada.", "Conflitos evitados");
            addItem(summary, "Escolha das disciplinas", "As disciplinas com médias mais baixas recebem prioridade. Se ainda não houver notas, o plano usa 'Estudo geral'.", "Personalização");
            renderEditableStudyPlan(proposedStudyPlan);
        } catch (error) {
            console.error("ORDO AI: erro ao gerar plano:", error);
            showResults("Não foi possível gerar o plano", error.message || "Verifica a ligação ao Supabase e tenta novamente.");
        }
    }



    // =====================================
    // 7. REORGANIZAÇÃO DE SESSÕES — V1.4
    // =====================================

    let proposedReorganization = [];
    let isSavingReorganization = false;

    function getIntervalsForDate(dateKey, data) {
        const date = parseDate(dateKey);
        if (!date) return [];

        const dayLabels = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
        const dayName = dayLabels[date.getDay()];
        const normalize = value => String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[-\s]?feira$/, "")
            .trim();

        const lessonsForDay = data.lessons.filter(
            lesson => normalize(lesson.day) === normalize(dayName)
        );
        return getLessonIntervalsForDate(lessonsForDay);
    }

    function addOccupiedInterval(map, dateKey, start, end) {
        if (!map.has(dateKey)) map.set(dateKey, []);
        map.get(dateKey).push({ start, end });
        map.get(dateKey).sort((a, b) => a.start - b.start);
    }

    async function generateReorganizationProposal() {
        showResults(
            "A analisar sessões por reorganizar",
            "O ORDO está a procurar novos horários sem alterar os teus registos."
        );
        const loading = addSection("A verificar o plano guardado");
        loading.appendChild(createElement("p", "ordo-ai-empty", "A consultar sessões pendentes, disponibilidade, aulas e compromissos..."));

        try {
            const { data: plans, error } = await supabaseClient
                .from("study_plans")
                .select("id, subject, session_date, start_time, duration_minutes, status, notes")
                .eq("status", "planned")
                .order("session_date", { ascending: true })
                .order("start_time", { ascending: true });

            if (error) throw error;

            const todayKey = localDateKey(today());
            const overdue = (plans || []).filter(
                session => session.session_date < todayKey
            );

            if (!overdue.length) {
                showResults(
                    "O teu plano está atualizado",
                    "Não encontrei sessões planeadas com datas anteriores a hoje. As sessões de hoje e futuras foram preservadas."
                );
                return;
            }

            const { data: availability, error: availabilityError } = await supabaseClient
                .from("study_availability")
                .select("id, day_of_week, start_time, end_time")
                .order("day_of_week", { ascending: true })
                .order("start_time", { ascending: true });

            if (availabilityError) throw availabilityError;
            savedAvailabilityRecords = availability || [];

            if (!savedAvailabilityRecords.length) {
                showResults("Falta definir disponibilidade", "Para reorganizar as sessões, primeiro guarda os teus períodos disponíveis na secção 'A minha disponibilidade'.");
                return;
            }

            const studentData = getStudentData();
            const eventDates = new Set(
                studentData.events.map(event => event.date).filter(Boolean)
            );
            const occupiedByDate = new Map();

            // Reservar as aulas e as sessões futuras já existentes.
            for (let offset = 1; offset <= 21; offset++) {
                const date = addDays(today(), offset);
                const dateKey = localDateKey(date);
                getIntervalsForDate(dateKey, studentData).forEach(interval => {
                    addOccupiedInterval(occupiedByDate, dateKey, interval.start, interval.end);
                });
            }

            (plans || []).filter(session => session.session_date >= todayKey).forEach(session => {
                const start = timeToMinutes(String(session.start_time).slice(0, 5));
                const duration = Number(session.duration_minutes);
                if (start !== null && Number.isFinite(duration) && duration > 0) {
                    addOccupiedInterval(
                        occupiedByDate,
                        session.session_date,
                        start,
                        start + duration
                    );
                }
            });

            proposedReorganization = [];
            const orderedOverdue = [...overdue].sort(
                (a, b) => a.session_date.localeCompare(b.session_date) ||
                    String(a.start_time).localeCompare(String(b.start_time))
            );

            for (const session of orderedOverdue) {
                const duration = Number(session.duration_minutes);
                const originalStart = timeToMinutes(String(session.start_time).slice(0, 5));

                if (!Number.isFinite(duration) || duration < 5 || duration > 240 || originalStart === null) {
                    continue;
                }

                let destination = null;

                for (let offset = 1; offset <= 21 && !destination; offset++) {
                    const date = addDays(today(), offset);
                    const dateKey = localDateKey(date);

                    // Os eventos não têm hora definida; o dia inteiro fica reservado.
                    if (eventDates.has(dateKey)) continue;

                    const dayAvailability = savedAvailabilityRecords
                        .filter(record => Number(record.day_of_week) === date.getDay())
                        .map(record => ({
                            start: timeToMinutes(String(record.start_time).slice(0, 5)),
                            end: timeToMinutes(String(record.end_time).slice(0, 5))
                        }))
                        .filter(slot => slot.start !== null && slot.end !== null && slot.end > slot.start)
                        .sort((a, b) => a.start - b.start);

                    for (const slot of dayAvailability) {
                        const busy = occupiedByDate.get(dateKey) || [];
                        const freeSlots = subtractBusyIntervals(slot.start, slot.end, busy);
                        const fittingSlot = freeSlots.find(
                            free => free.end - free.start >= duration
                        );

                        if (fittingSlot) {
                            destination = {
                                session_date: dateKey,
                                start_time: minutesToTime(fittingSlot.start)
                            };
                            addOccupiedInterval(
                                occupiedByDate,
                                dateKey,
                                fittingSlot.start,
                                fittingSlot.start + duration
                            );
                            break;
                        }
                    }
                }

                if (destination) {
                    proposedReorganization.push({
                        id: session.id,
                        subject: session.subject,
                        oldDate: session.session_date,
                        oldTime: String(session.start_time).slice(0, 5),
                        duration_minutes: duration,
                        newDate: destination.session_date,
                        newTime: destination.start_time
                    });
                }
            }

            showResults(
                "Proposta de reorganização",
                "Revê as alterações antes de as confirmar. Nenhuma sessão foi modificada ainda."
            );

            const summary = addSection("Resultado da análise");
            addItem(
                summary,
                `${overdue.length} sessão(ões) em atraso`,
                `${proposedReorganization.length} encontraram um novo horário nos próximos 21 dias.`,
                "Análise"
            );

            if (!proposedReorganization.length) {
                addItem(
                    summary,
                    "Não foi encontrado um horário compatível",
                    "Experimenta alargar a tua disponibilidade ou rever os horários das aulas e compromissos.",
                    "Sem proposta"
                );
                return;
            }

            const listSection = addSection("Novos horários sugeridos");
            proposedReorganization.forEach(item => {
                addItem(
                    listSection,
                    item.subject || "Estudo geral",
                    `${formatDate(item.oldDate)} às ${item.oldTime} → ${formatDate(item.newDate)} às ${item.newTime} · ${item.duration_minutes} min`,
                    "Reagendada"
                );
            });

            if (proposedReorganization.length < overdue.length) {
                addItem(
                    listSection,
                    `${overdue.length - proposedReorganization.length} sessão(ões) sem novo horário`,
                    "Estas sessões não serão alteradas. Podes tentar novamente depois de atualizar a disponibilidade.",
                    "Por resolver"
                );
            }

            const actions = createElement("div", "ordo-ai-plan-actions");
            const confirmButton = createElement("button", "ordo-ai-plan-save", "Confirmar reorganização");
            confirmButton.type = "button";
            confirmButton.addEventListener("click", saveReorganization);
            const cancelButton = createElement("button", "ordo-ai-plan-regenerate", "Cancelar");
            cancelButton.type = "button";
            cancelButton.addEventListener("click", () => {
                proposedReorganization = [];
                showResults("Reorganização cancelada", "O teu plano guardado não foi alterado.");
            });
            actions.append(confirmButton, cancelButton);
            resultsContent.appendChild(actions);
        } catch (error) {
            console.error("ORDO AI 1.4: erro ao preparar reorganização:", error);
            showResults(
                "Não foi possível reorganizar o plano",
                error.message || "Verifica a ligação ao Supabase e tenta novamente."
            );
        }
    }

    async function saveReorganization(event) {
        if (isSavingReorganization || !proposedReorganization.length) return;

        const button = event.currentTarget;
        isSavingReorganization = true;
        button.disabled = true;
        button.textContent = "A atualizar...";

        const updated = [];

        try {
            for (const item of proposedReorganization) {
                const { data, error } = await supabaseClient
                    .from("study_plans")
                    .update({
                        session_date: item.newDate,
                        start_time: item.newTime
                    })
                    .eq("id", item.id)
                    .eq("status", "planned")
                    .select("id")
                    .maybeSingle();

                if (error) throw error;
                if (!data) {
                    throw new Error("Uma sessão já não está pendente ou não pode ser atualizada. Atualiza a análise antes de tentar novamente.");
                }

                updated.push(item);
            }

            proposedReorganization = [];
            showResults(
                "Plano reorganizado",
                `${updated.length} sessão(ões) foram atualizadas. As restantes sessões do teu plano foram preservadas.`
            );
            const section = addSection("Alterações guardadas");
            addItem(section, `${updated.length} sessão(ões) reagendadas`, "Podes consultar os novos horários no teu plano de estudo.", "Concluído");
        } catch (error) {
            console.error("ORDO AI 1.4: erro ao guardar reorganização:", error);

            // Tentar repor os horários originais se uma atualização parcial falhar.
            for (const item of updated.reverse()) {
                const { error: rollbackError } = await supabaseClient
                    .from("study_plans")
                    .update({
                        session_date: item.oldDate,
                        start_time: item.oldTime
                    })
                    .eq("id", item.id)
                    .eq("status", "planned");
                if (rollbackError) {
                    console.error("ORDO AI 1.4: não foi possível reverter uma alteração:", rollbackError);
                }
            }

            showResults(
                "Não foi possível guardar a reorganização",
                `${error.message || "Ocorreu um erro ao atualizar o plano."} O ORDO tentou repor as alterações parciais. Confirma o plano antes de repetir.`
            );
        } finally {
            isSavingReorganization = false;
        }
    }



    // =====================================
    // 6. OBJETIVOS E EVOLUÇÃO
    // =====================================

    function analyzeGoals() {
        const data = getStudentData();

        const validGoals = data.goals.filter(goal =>
            goal && typeof goal.name === "string" && goal.name.trim()
        );

        const completedGoals = validGoals.filter(goal => goal.completed);
        const activeGoals = validGoals.filter(goal => !goal.completed);

        const overdueGoals = activeGoals
            .filter(goal => {
                const remainingDays = daysUntil(goal.date);
                return remainingDays !== null && remainingDays < 0;
            })
            .sort((a, b) => a.date.localeCompare(b.date));

        const upcomingGoals = activeGoals
            .filter(goal => {
                const remainingDays = daysUntil(goal.date);
                return remainingDays !== null &&
                    remainingDays >= 0 &&
                    remainingDays <= 14;
            })
            .sort((a, b) => a.date.localeCompare(b.date));

        const withoutDeadline = activeGoals.filter(goal => !goal.date);

        const percentage = validGoals.length
            ? Math.round((completedGoals.length / validGoals.length) * 100)
            : 0;

        showResults(
            "Os teus objetivos e a tua evolução",
            "Uma visão geral dos objetivos que definiste, dos que já concluíste e daqueles que precisam de atenção."
        );

        const overview = addSection("O teu progresso");

        const summary = createElement("div", "ordo-ai-goal-summary");
        const metrics = [
            ["Total", validGoals.length],
            ["Concluídos", completedGoals.length],
            ["Por concluir", activeGoals.length],
            ["Fora do prazo", overdueGoals.length]
        ];

        metrics.forEach(([label, value]) => {
            const metric = createElement("div", "ordo-ai-goal-metric");
            metric.append(
                createElement("strong", "", value),
                createElement("span", "", label)
            );
            summary.appendChild(metric);
        });

        overview.appendChild(summary);

        const progress = createElement("div", "ordo-ai-goal-progress");
        const progressHeading = createElement("div", "ordo-ai-goal-progress-heading");
        progressHeading.append(
            createElement("strong", "", `${percentage}% concluído`),
            createElement("span", "", `${completedGoals.length}/${validGoals.length} objetivos`)
        );

        const track = createElement("div", "ordo-ai-goal-progress-track");
        const fill = createElement("div", "ordo-ai-goal-progress-fill");
        fill.style.width = `${percentage}%`;
        track.appendChild(fill);
        progress.append(progressHeading, track);
        overview.appendChild(progress);

        if (validGoals.length === 0) {
            overview.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    "Ainda não definiste objetivos. Cria alguns na secção Objetivos para começares a acompanhar a tua evolução."
                )
            );
            return;
        }

        // Recomendações baseadas apenas nos prazos e estados registados.
        const recommendations = addSection("O que merece a tua atenção");

        if (overdueGoals.length > 0) {
            recommendations.appendChild(
                createElement(
                    "p",
                    "ordo-ai-goal-advice is-warning",
                    `Tens ${overdueGoals.length} objetivo(s) com o prazo ultrapassado. Revê se ainda são relevantes e decide qual deve ser o próximo passo.`
                )
            );
        }

        if (upcomingGoals.length > 0) {
            recommendations.appendChild(
                createElement(
                    "p",
                    "ordo-ai-goal-advice",
                    `Tens ${upcomingGoals.length} objetivo(s) com prazo nos próximos 14 dias. Reserva algum tempo para os acompanhar.`
                )
            );
        }

        if (withoutDeadline.length > 0) {
            recommendations.appendChild(
                createElement(
                    "p",
                    "ordo-ai-goal-advice",
                    `${withoutDeadline.length} objetivo(s) ainda não têm data-limite. Definir um prazo pode ajudar-te a transformá-los em passos mais concretos.`
                )
            );
        }

        if (
            overdueGoals.length === 0 &&
            upcomingGoals.length === 0 &&
            withoutDeadline.length === 0 &&
            activeGoals.length > 0
        ) {
            recommendations.appendChild(
                createElement(
                    "p",
                    "ordo-ai-goal-advice",
                    "Não tens objetivos atrasados nem prazos próximos. Continua a acompanhar os objetivos em aberto."
                )
            );
        }

        if (activeGoals.length === 0) {
            recommendations.appendChild(
                createElement(
                    "p",
                    "ordo-ai-goal-advice",
                    "Todos os objetivos registados estão concluídos. Podes definir novos objetivos quando estiveres preparado."
                )
            );
        }

        const attentionGoals = [...overdueGoals, ...upcomingGoals]
            .filter((goal, index, list) =>
                list.findIndex(item => item.id === goal.id) === index
            );

        const attentionSection = addSection("Objetivos a acompanhar");

        if (attentionGoals.length === 0) {
            attentionSection.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    activeGoals.length
                        ? "Não existem objetivos com prazos próximos ou ultrapassados."
                        : "Não tens objetivos pendentes."
                )
            );
        } else {
            attentionGoals.slice(0, 8).forEach(goal => {
                const remainingDays = daysUntil(goal.date);
                let status;

                if (remainingDays < 0) {
                    status = `Prazo ultrapassado · ${formatDate(goal.date)}`;
                } else if (remainingDays === 0) {
                    status = "Prazo hoje";
                } else {
                    status = `Prazo daqui a ${remainingDays} dia(s) · ${formatDate(goal.date)}`;
                }

                addItem(
                    attentionSection,
                    goal.name,
                    `${goal.category || "Sem categoria"} · ${status}`,
                    remainingDays < 0 ? "A rever" : "Próximo"
                );
            });
        }

        const completedSection = addSection("Objetivos concluídos");

        if (completedGoals.length === 0) {
            completedSection.appendChild(
                createElement(
                    "p",
                    "ordo-ai-empty",
                    "Ainda não marcaste nenhum objetivo como concluído."
                )
            );
        } else {
            completedGoals.slice(0, 6).forEach(goal => {
                addItem(
                    completedSection,
                    goal.name,
                    goal.category || "Sem categoria",
                    "Concluído"
                );
            });
        }

        const categories = {};
        validGoals.forEach(goal => {
            const category = String(goal.category || "Sem categoria").trim();
            categories[category] = (categories[category] || 0) + 1;
        });

        const categorySection = addSection("Distribuição por categoria");
        Object.entries(categories)
            .sort((a, b) => b[1] - a[1])
            .forEach(([category, count]) => {
                addItem(
                    categorySection,
                    category,
                    `${count} objetivo(s)`,
                    "Categoria"
                );
            });
    }




    // =====================================
    // 1.6 — CONVERSA ACADÉMICA LOCAL
    // Motor baseado nos dados registados, sem serviços externos.
    // =====================================

    const chatForm = document.getElementById("ordo-ai-chat-form");
    const chatInput = document.getElementById("ordo-ai-chat-input");
    const chatMessages = document.getElementById("ordo-ai-chat-messages");
    let lastChatIntent = "";
    let lastChatSubject = "";

    function normalizeChatText(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("pt-PT")
            .trim();
    }

    function chatDateLabel(value) {
        if (!value) return "Sem data definida";
        const remaining = daysUntil(value);
        if (remaining === null) return formatDate(value);
        if (remaining < 0) return `Prazo ultrapassado (${formatDate(value)})`;
        if (remaining === 0) return `Hoje (${formatDate(value)})`;
        if (remaining === 1) return `Amanhã (${formatDate(value)})`;
        return `Daqui a ${remaining} dias (${formatDate(value)})`;
    }

    function chatAddMessage(message, sender) {
        if (!chatMessages) return;
        const article = createElement("div", `ordo-ai-message ordo-ai-message-${sender}`);
        if (sender === "assistant") {
            article.appendChild(createElement("span", "ordo-ai-message-avatar", "O"));
        }
        const body = createElement("div", "");
        body.appendChild(createElement("small", "", sender === "assistant" ? "ORDO AI" : "TU"));
        body.appendChild(createElement("p", "", message));
        article.appendChild(body);
        chatMessages.appendChild(article);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function chatFormatList(items, emptyMessage, formatter) {
        if (!items.length) return emptyMessage;
        return items.slice(0, 7).map((item, index) => `${index + 1}. ${formatter(item)}`).join("\n");
    }

    function chatFindSubject(query, data) {
        const subjects = [...new Set([
            ...data.grades.map(item => item.name),
            ...data.lessons.map(item => item.subject),
            ...data.studySessions.map(item => item.subject)
        ].filter(Boolean))];
        const normalized = normalizeChatText(query);
        return subjects.find(subject => normalized.includes(normalizeChatText(subject))) || "";
    }

    function chatReply(rawMessage) {
        const query = normalizeChatText(rawMessage);
        const data = getStudentData();
        const subject = chatFindSubject(rawMessage, data) || lastChatSubject;
        const asksGrades = /nota|notas|media|medias|classifica|classificacoes|avalia/.test(query);
        const asksTasks = /tarefa|tarefas|trabalho|trabalhos|pendente|pendentes|entrega|entregas/.test(query);
        const asksEvents = /teste|testes|evento|eventos|proximo|proximos|calendario|apresenta/.test(query);
        const asksGoals = /objetivo|objetivos|meta|metas|progresso/.test(query);
        const asksSchedule = /horario|aulas|aula|disciplinas|tempo livre|disponibilidade/.test(query);
        const asksStudy = /estudei|estudo|estudar|sessao|sessoes|horas de estudo|tempo de estudo/.test(query);
        const asksPriority = /prioridade|prioridades|urgente|organizar|organiza|comeco|comecar|fazer primeiro|ajuda/.test(query);

        if (/^(ola|ola!|bom dia|boa tarde|boa noite|hey|hello)$/.test(query)) {
            return "Olá! Posso consultar os dados que registaste no ORDO. Pergunta-me, por exemplo, quais são as tarefas pendentes, como estão as tuas notas ou o que tens nos próximos dias.";
        }

        if (asksGrades || (subject && /e .*\??$/.test(query) && lastChatIntent === "grades")) {
            lastChatIntent = "grades";
            if (subject) lastChatSubject = subject;
            const selected = data.grades.filter(item => !subject || normalizeChatText(item.name) === normalizeChatText(subject));
            if (!selected.length) return subject ? `Ainda não encontrei notas registadas para ${subject}.` : "Ainda não tens notas registadas no ORDO.";
            const grouped = new Map();
            selected.forEach(item => {
                const key = item.name || "Sem disciplina";
                if (!grouped.has(key)) grouped.set(key, []);
                grouped.get(key).push(item);
            });
            const summaries = [...grouped.entries()].map(([name, records]) => {
                const totalWeight = records.reduce((sum, item) => sum + (Number(item.weight) || 1), 0);
                const average = totalWeight ? records.reduce((sum, item) => sum + (Number(item.grade) * (Number(item.weight) || 1)), 0) / totalWeight : 0;
                return `${name}: ${average.toFixed(1).replace('.', ',')} valores (${records.length} registo(s))`;
            });
            return `${subject ? `Notas de ${subject}` : "Resumo das tuas notas"}:\n${summaries.join("\n")}\n\nAs médias são calculadas com os pesos que registaste.`;
        }

        if (asksTasks) {
            lastChatIntent = "tasks";
            const pending = data.tasks.filter(item => !item.completed).sort((a,b) => (daysUntil(a.date) ?? 9999) - (daysUntil(b.date) ?? 9999));
            return `Tarefas por concluir:\n${chatFormatList(pending, "Não tens tarefas pendentes registadas.", item => `${item.name} — ${item.priority || "Prioridade não definida"} · ${chatDateLabel(item.date)}`)}`;
        }

        if (asksEvents) {
            lastChatIntent = "events";
            const upcoming = data.events.filter(item => daysUntil(item.date) !== null && daysUntil(item.date) >= 0).sort((a,b) => String(a.date).localeCompare(String(b.date)));
            return `Próximos eventos:\n${chatFormatList(upcoming, "Não tens eventos futuros registados.", item => `${item.name} — ${item.type || "Evento"} · ${chatDateLabel(item.date)}`)}`;
        }

        if (asksGoals) {
            lastChatIntent = "goals";
            const completed = data.goals.filter(item => item.completed).length;
            const pending = data.goals.filter(item => !item.completed);
            return `Progresso dos teus objetivos: ${completed}/${data.goals.length} concluídos (${data.goals.length ? Math.round(completed / data.goals.length * 100) : 0}%).\n\nPor concluir:\n${chatFormatList(pending, "Todos os objetivos registados estão concluídos.", item => `${item.name} — ${item.category || "Sem categoria"} · ${chatDateLabel(item.date)}`)}`;
        }

        if (asksSchedule) {
            lastChatIntent = "schedule";
            const days = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
            const lessons = data.lessons.slice().sort((a,b) => String(a.day).localeCompare(String(b.day), "pt-PT") || String(a.start).localeCompare(String(b.start)));
            return `Aulas registadas no teu horário:\n${chatFormatList(lessons, "Ainda não tens aulas registadas no horário.", item => `${item.day || "Dia não definido"}: ${item.subject || "Disciplina"} · ${item.start || "?"}–${item.end || "?"}`)}\n\nPara identificar períodos livres com precisão, mantém também atualizada a tua disponibilidade de estudo.`;
        }

        if (asksStudy) {
            lastChatIntent = "study";
            const totalSeconds = data.studySessions.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const bySubject = new Map();
            data.studySessions.forEach(item => bySubject.set(item.subject || "Estudo geral", (bySubject.get(item.subject || "Estudo geral") || 0) + (Number(item.duration) || 0)));
            const details = [...bySubject.entries()].sort((a,b) => b[1] - a[1]).slice(0,5).map(([name, seconds]) => `${name}: ${Math.round(seconds / 60)} min`).join("\n");
            return `Histórico de estudo registado: ${hours} h e ${minutes} min, distribuídos por ${data.studySessions.length} sessão(ões).${details ? `\n\nPor disciplina:\n${details}` : ""}`;
        }

        if (asksPriority) {
            lastChatIntent = "priority";
            const pending = data.tasks.filter(item => !item.completed).sort((a,b) => calculateTaskPriority(b) - calculateTaskPriority(a));
            const events = data.events.filter(item => daysUntil(item.date) !== null && daysUntil(item.date) >= 0 && daysUntil(item.date) <= 7).sort((a,b) => String(a.date).localeCompare(String(b.date)));
            let answer = `Para começares, eu olharia primeiro para:\n${chatFormatList(pending, "Não tens tarefas pendentes registadas.", item => `${item.name} — ${item.priority || "Prioridade normal"} · ${chatDateLabel(item.date)}`)}`;
            if (events.length) answer += `\n\nCompromissos desta semana:\n${chatFormatList(events, "", item => `${item.name} · ${chatDateLabel(item.date)}`)}`;
            return answer;
        }

        if (subject) {
            lastChatSubject = subject;
            return `Encontrei a disciplina ${subject}. Se quiseres, pergunta pelas tuas notas, sessões de estudo ou aulas dessa disciplina.`;
        }

        return "Consigo ajudar com os dados registados no ORDO: notas e médias, tarefas pendentes, testes e eventos, objetivos, horário e histórico de estudo. Experimenta fazer uma pergunta mais específica, por exemplo: «Quais são as minhas tarefas pendentes?»";
    }

    if (chatForm && chatInput && chatMessages) {
        chatForm.addEventListener("submit", event => {
            event.preventDefault();
            const message = chatInput.value.trim();
            if (!message) return;
            chatAddMessage(message, "user");
            chatInput.value = "";
            chatInput.focus();
            const reply = chatReply(message);
            chatAddMessage(reply, "assistant");
        });
    }


    // =====================================
    // LIGAR CARTÕES ÀS FUNCIONALIDADES
    // =====================================

    function runAction(action) {
        switch (action) {
            case "plan":
                generatePersonalizedStudyPlan();
                break;

            case "week":
                analyzeWeek();
                break;

            case "priorities":
                analyzePriorities();
                break;

            case "grades":
                analyzeGrades();
                break;

            case "study":
                analyzeStudy();
                break;

            case "reorganize":
                generateReorganizationProposal();
                break;

            case "goals":
                analyzeGoals();
                break;

            default:
                console.warn("ORDO AI: ação desconhecida:", action);
        }
    }

    actionCards.forEach(card => {

        card.addEventListener("click", () => {
            runAction(card.dataset.ordoAiAction);
        });

        card.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                runAction(card.dataset.ordoAiAction);
            }
        });

    });

    console.log("ORDO AI 1.6 inicializado.");

});
