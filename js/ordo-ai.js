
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
    // LIGAR CARTÕES ÀS FUNCIONALIDADES
    // =====================================

    function runAction(action) {
        switch (action) {
            case "plan":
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

    console.log("ORDO AI 1.0 inicializado.");

});
