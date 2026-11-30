
console.log("ORDO iniciado!");

// =====================================
// NAVEGAÇÃO ENTRE SECÇÕES
// =====================================

// Selecionar os elementos dos menus
const menuItems = document.querySelectorAll(
    ".ordo-nav-link, .sidebar-profile-link"
);

// Navegar para uma secção
function navigateToSection(sectionId, updateURL = true) {

    const selectedPage = document.getElementById(sectionId);

    // Verificar se a secção existe
    if (!selectedPage || !selectedPage.classList.contains("page")) {
        return;
    }

    console.log("Secção selecionada:", sectionId);

    // Atualizar todos os links dos dois menus
    menuItems.forEach(link => {

        const linkSection = link.getAttribute("href")?.substring(1);

        link.classList.toggle("active", linkSection === sectionId);

    });

    // Esconder todas as páginas
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    // Mostrar a página selecionada
    selectedPage.classList.add("active");

    // Atualizar o endereço sem provocar saltos na página
    if (updateURL && window.location.hash !== `#${sectionId}`) {
        history.pushState(null, "", `#${sectionId}`);
    }
}


// DETETAR CLIQUES NOS MENUS

menuItems.forEach(item => {

    item.addEventListener("click", function(event) {

        event.preventDefault();

        const sectionId = this.getAttribute("href").substring(1);

        navigateToSection(sectionId);

    });

});


// SUPORTAR OS BOTÕES DE AVANÇAR E RETROCEDER DO NAVEGADOR

window.addEventListener("popstate", function() {

    const sectionId = window.location.hash.substring(1) || "dashboard";

    navigateToSection(sectionId, false);

});


// ABRIR A SECÇÃO INDICADA NO ENDEREÇO AO INICIAR

const initialSection = window.location.hash.substring(1) || "dashboard";

navigateToSection(initialSection, false);


// =====================================
// DATA ATUAL
// =====================================

const dateElement = document.getElementById("today-date");

const today = new Date();

const formattedDate = today.toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

if (dateElement) {
    dateElement.textContent = formattedDate;
}

// SISTEMA DE NOTAS

// =================================
// SISTEMA DE NOTAS AVANÇADO
// =================================


// ELEMENTOS HTML

const subjectName = document.getElementById("subject-name");
const subjectGrade = document.getElementById("subject-grade");
const subjectWeight = document.getElementById("subject-weight");
const subjectPeriod = document.getElementById("subject-period");

const subjectSchoolYear =
    document.getElementById("subject-school-year");

const schoolYearFilter =
    document.getElementById("school-year-filter");

const addGradeButton = document.getElementById("add-grade");

const gradeList = document.getElementById("grade-list");
const globalAverage = document.getElementById("global-average");

const periodFilter = document.getElementById("period-filter");
const averageDescription = document.getElementById("average-description");


// CARREGAR DADOS GUARDADOS

let grades = [];

try {
    const savedGrades = JSON.parse(localStorage.getItem("mikes-grades"));

    grades = Array.isArray(savedGrades) ? savedGrades : [];
} catch (error) {
    console.error("Erro ao carregar classificações:", error);
}


// ADICIONAR CLASSIFICAÇÃO

addGradeButton.addEventListener("click", async function() {

    const name = subjectName.value.trim();
    const grade = Number(subjectGrade.value);
    const weight = Number(subjectWeight.value);
    const period = subjectPeriod.value;
    const schoolYear = Number(subjectSchoolYear.value);

    if (name === "" || subjectGrade.value === "") {
        alert("Preenche a disciplina e a classificação.");
        return;
    }

    if (!Number.isFinite(grade) || grade < 0 || grade > 20) {
        alert("A classificação deve estar entre 0 e 20.");
        return;
    }

    if (!Number.isInteger(weight) || weight < 1 || weight > 100) {
        alert("O peso deve estar entre 1 e 100.");
        return;
    }

   const { data: newGrade, error } = await supabaseClient
        .from("grades")
        .insert({
            name: name,
            grade: grade,
            weight: weight,
            period: period,
            school_year: schoolYear
        })
        .select("id, name, grade, weight, period, school_year")
        .single();

    if (error) {
        console.error("Erro ao adicionar classificação:", error);
        alert("Não foi possível guardar a classificação.");
        return;
    }

    grades.push(newGrade);

    updateGrades();
    updateDashboard();

    subjectName.value = "";
    subjectGrade.value = "";
    subjectWeight.value = "100";

});


// CALCULAR MÉDIA PONDERADA

function calculateAverage(list) {

    if (list.length === 0) {
        return null;
    }

    let totalPoints = 0;
    let totalWeight = 0;

    list.forEach(function(subject) {

        totalPoints += subject.grade * subject.weight;
        totalWeight += subject.weight;

    });

    return totalPoints / totalWeight;

}


// =====================================
// ORDO — HISTÓRICO ACADÉMICO
// =====================================

function updateAcademicHistory() {

    const years = [10, 11, 12];

    const averages = [];

    years.forEach(function(year) {

        const yearGrades = grades.filter(function(subject) {
            return Number(subject.school_year) === year;
        });

        const average = calculateAverage(yearGrades);

        const averageElement =
            document.getElementById(`academic-average-${year}`);

        const countElement =
            document.getElementById(`academic-count-${year}`);

        const progressElement =
            document.getElementById(`academic-progress-${year}`);

        if (averageElement) {
            averageElement.textContent =
                average === null
                    ? "--"
                    : average.toFixed(2).replace(".", ",");
        }

        if (countElement) {
            countElement.textContent =
                `${yearGrades.length} avaliação(ões) registada(s)`;
        }

        if (progressElement) {
            progressElement.style.width =
                average === null
                    ? "0%"
                    : `${Math.min(100, Math.max(0, average / 20 * 100))}%`;
        }

        if (average !== null) {
            averages.push({
                average: average,
                weight: yearGrades.reduce(function(total, subject) {
                    return total + Number(subject.weight);
                }, 0)
            });
        }

    });

    // MÉDIA GLOBAL DOS ANOS COM CLASSIFICAÇÕES

    const totalWeight = averages.reduce(
        (total, item) => total + item.weight,
        0
    );

    const globalAverage =
        totalWeight > 0
            ? averages.reduce(
                (total, item) => total + item.average * item.weight,
                0
            ) / totalWeight
            : null;

    const historyAverage =
        document.getElementById("academic-history-average");

    const historyDescription =
        document.getElementById("academic-history-description");

    if (historyAverage) {
        historyAverage.textContent =
            globalAverage === null
                ? "--"
                : globalAverage.toFixed(2).replace(".", ",");
    }

    if (historyDescription) {
        historyDescription.textContent =
            globalAverage === null
                ? "Ainda não existem avaliações associadas a um ano escolar."
                : "Média ponderada das avaliações registadas nos anos escolares.";
    }

}



// =====================================
// ORDO — ANÁLISE ACADÉMICA
// =====================================

function updateAcademicInsights() {

    updateAcademicTargetDisplay(window.ordoAcademicTarget);

    const gradeCount = document.getElementById("academic-grade-count");
    const subjectCount = document.getElementById("academic-subject-count");
    const subjectStatistics = document.getElementById("academic-subject-statistics");

    if (!gradeCount || !subjectCount || !subjectStatistics) return;

    // Número total de avaliações
    gradeCount.textContent = grades.length;

    // Agrupar avaliações por disciplina
    const subjects = {};

    grades.forEach(grade => {

        const name = grade.name.trim();

        if (!subjects[name]) {
            subjects[name] = [];
        }

        subjects[name].push(grade);

    });

    const subjectNames = Object.keys(subjects);

    // Número de disciplinas
    subjectCount.textContent = subjectNames.length;

    // Estado vazio
    subjectStatistics.innerHTML = "";

    if (subjectNames.length === 0) {

        subjectStatistics.textContent =
            "Ainda não existem classificações para analisar.";

        return;
    }

    // Calcular estatísticas de cada disciplina
    const statistics = subjectNames.map(name => {

        const subjectGrades = subjects[name];

        const average = calculateAverage(subjectGrades);

        const bestGrade = Math.max(
            ...subjectGrades.map(item => Number(item.grade))
        );

        return {
            name,
            average,
            bestGrade,
            count: subjectGrades.length
        };

    });

    // Ordenar da melhor média para a mais baixa
    statistics.sort((a, b) => b.average - a.average);

    // Construir cartões de análise
    statistics.forEach(subject => {

        const card = document.createElement("div");
        card.className = "academic-subject-row";

        const information = document.createElement("div");
        information.className = "academic-subject-information";

        const name = document.createElement("strong");
        name.textContent = subject.name;

        const details = document.createElement("small");
        details.textContent =
            `${subject.count} avaliação(ões) · Melhor nota: ${subject.bestGrade.toLocaleString("pt-PT")}`;

        information.appendChild(name);
        information.appendChild(details);

        const average = document.createElement("strong");
        average.className = "academic-subject-average";
        average.textContent =
            subject.average.toLocaleString("pt-PT", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1
            });

        const progress = document.createElement("div");
        progress.className = "academic-subject-progress";

        const progressFill = document.createElement("div");
        progressFill.className = "academic-subject-progress-fill";

        progressFill.style.width =
            `${Math.min(100, Math.max(0, subject.average / 20 * 100))}%`;

        progress.appendChild(progressFill);

        const top = document.createElement("div");
        top.className = "academic-subject-top";

        top.appendChild(information);
        top.appendChild(average);

        card.appendChild(top);
        card.appendChild(progress);

        subjectStatistics.appendChild(card);

        updateAcademicEvolution();
    });

    updateAcademicHistory();
}


// =====================================
// ORDO — EVOLUÇÃO ACADÉMICA
// =====================================

function updateAcademicEvolution() {

    const chart = document.getElementById("academic-evolution-chart");

    if (!chart) return;

    chart.innerHTML = "";

    if (grades.length === 0) {
        chart.textContent =
            "Adiciona classificações para acompanhar a tua evolução.";
        return;
    }

    // Agrupar avaliações por período
    const periods = {};

    grades.forEach(grade => {

        const period = grade.period || "Sem período definido";

        if (!periods[period]) {
            periods[period] = [];
        }

        periods[period].push(grade);

    });

    // Manter a ordem dos períodos encontrados
    Object.entries(periods).forEach(([period, periodGrades]) => {

        const average = calculateAverage(periodGrades);

        const row = document.createElement("div");
        row.className = "academic-period-row";

        const heading = document.createElement("div");
        heading.className = "academic-period-heading";

        const name = document.createElement("strong");
        name.textContent = period;

        const value = document.createElement("strong");
        value.textContent = average.toLocaleString("pt-PT", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        });

        heading.appendChild(name);
        heading.appendChild(value);

        const progress = document.createElement("div");
        progress.className = "academic-period-progress";

        const fill = document.createElement("div");
        fill.className = "academic-period-progress-fill";

        fill.style.width =
            `${Math.min(100, Math.max(0, average / 20 * 100))}%`;

        progress.appendChild(fill);

        const count = document.createElement("small");
        count.className = "academic-period-count";
        count.textContent =
            `${periodGrades.length} avaliação(ões)`;

        row.appendChild(heading);
        row.appendChild(progress);
        row.appendChild(count);

        chart.appendChild(row);

    });

}



// ATUALIZAR A PÁGINA

function updateGrades() {

    const selectedPeriod = periodFilter.value;

    const selectedSchoolYear = schoolYearFilter
        ? schoolYearFilter.value
        : "Todos";

    // FILTRAR POR PERÍODO E ANO ESCOLAR
    const filteredGrades = grades.filter(function(subject) {

        const matchesPeriod =
            selectedPeriod === "Todos" ||
            subject.period === selectedPeriod;

        const matchesSchoolYear =
            selectedSchoolYear === "Todos" ||
            Number(subject.school_year) === Number(selectedSchoolYear);

        return matchesPeriod && matchesSchoolYear;

    });

    // CALCULAR MÉDIA
    const average = calculateAverage(filteredGrades);

    globalAverage.textContent =
        average === null ? "--" : average.toFixed(2);

    averageDescription.textContent =
        (selectedSchoolYear === "Todos"
            ? "Todos os anos"
            : selectedSchoolYear + ".º ano")
        + " · "
        + (selectedPeriod === "Todos"
            ? "Todos os períodos"
            : selectedPeriod);

    gradeList.innerHTML = "";

    if (filteredGrades.length === 0) {

        gradeList.textContent =
            "Ainda não existem classificações neste filtro.";

        updateAcademicInsights();

        return;
    }

    filteredGrades.forEach(function(subject) {

        const item = document.createElement("div");

        item.classList.add("grade-item");

        const info = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = subject.name;

        const details = document.createElement("small");

        const schoolYearText =
            subject.school_year
                ? subject.school_year + ".º ano"
                : "Ano não definido";

        details.textContent =
            schoolYearText +
            " · " +
            subject.period +
            " · Peso " +
            subject.weight +
            "%";

        info.appendChild(name);
        info.appendChild(document.createElement("br"));
        info.appendChild(details);

        const grade = document.createElement("strong");

        grade.textContent =
            Number(subject.grade).toFixed(1) + " valores";


        // EDITAR

        const editButton = document.createElement("button");

        editButton.textContent = "Editar";
        editButton.classList.add("edit-button");

        editButton.addEventListener("click", async function() {

            const newGrade = prompt(
                "Nova classificação:",
                subject.grade
            );

            if (newGrade === null) return;

            if (newGrade.trim() === "") {
                alert("Introduz uma classificação.");
                return;
            }

            const value = Number(newGrade);

            if (!Number.isFinite(value) || value < 0 || value > 20) {
                alert("A classificação deve estar entre 0 e 20.");
                return;
            }

            const newWeight = prompt(
                "Novo peso (%):",
                subject.weight
            );

            if (newWeight === null) return;

            const weightValue = Number(newWeight);

            if (
                !Number.isInteger(weightValue) ||
                weightValue < 1 ||
                weightValue > 100
            ) {
                alert("O peso deve estar entre 1 e 100.");
                return;
            }

            const { error } = await supabaseClient
                .from("grades")
                .update({
                    grade: value,
                    weight: weightValue
                })
                .eq("id", subject.id);

            if (error) {
                console.error("Erro ao editar classificação:", error);
                alert("Não foi possível atualizar a classificação.");
                return;
            }

            subject.grade = value;
            subject.weight = weightValue;

            updateGrades();
            updateDashboard();

        });


        // ELIMINAR

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Eliminar";
        deleteButton.classList.add("delete-button");

        deleteButton.addEventListener("click", async function() {

            const confirmed = confirm(
                "Queres eliminar esta classificação?"
            );

            if (!confirmed) return;

            const { error } = await supabaseClient
                .from("grades")
                .delete()
                .eq("id", subject.id);

            if (error) {
                console.error("Erro ao eliminar classificação:", error);
                alert("Não foi possível eliminar a classificação.");
                return;
            }

            grades = grades.filter(function(item) {
                return item.id !== subject.id;
            });

            updateGrades();
            updateDashboard();

        });


        // ADICIONAR ELEMENTOS À PÁGINA

        item.appendChild(info);
        item.appendChild(grade);
        item.appendChild(editButton);
        item.appendChild(deleteButton);

        gradeList.appendChild(item);

    });

    updateAcademicInsights();

}



// FILTRAR POR PERÍODO E ANO ESCOLAR

periodFilter.addEventListener("change", updateGrades);

schoolYearFilter?.addEventListener("change", updateGrades);

// =====================================
// SISTEMA DE CALENDÁRIO ORDO 2.0
// =====================================

const eventName = document.getElementById("event-name");
const eventDate = document.getElementById("event-date");
const eventType = document.getElementById("event-type");
const addEventButton = document.getElementById("add-event");
const eventList = document.getElementById("event-list");

// Elementos do novo calendário

const calendarDays = document.getElementById("calendar-days");
const calendarMonthLabel = document.getElementById("calendar-month-label");
const calendarSelectedDate = document.getElementById("calendar-selected-date");
const calendarDayCount = document.getElementById("calendar-day-count");

const calendarPrevMonth = document.getElementById("calendar-prev-month");
const calendarNextMonth = document.getElementById("calendar-next-month");
const calendarTodayButton = document.getElementById("calendar-today-button");
const calendarAddEventButton = document.getElementById("calendar-add-event");

// Datas

function getLocalDateString(date) {

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");

}

function parseLocalDate(dateString) {

    const [year, month, day] = dateString.split("-").map(Number);

    return new Date(year, month - 1, day);

}

function formatCalendarDate(dateString) {

    return parseLocalDate(dateString).toLocaleDateString("pt-PT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

}

const calendarToday = new Date();

let selectedCalendarDate = getLocalDateString(calendarToday);

let displayedCalendarMonth = new Date(
    calendarToday.getFullYear(),
    calendarToday.getMonth(),
    1
);


// CARREGAR EVENTOS LOCAIS

let events = [];

try {

    const savedEvents = JSON.parse(localStorage.getItem("mikes-events"));

    events = Array.isArray(savedEvents) ? savedEvents : [];

} catch (error) {

    console.error("Erro ao carregar eventos:", error);

}


// CARREGAR EVENTOS DO SUPABASE

async function loadEventsFromSupabase() {

    const { data, error } = await supabaseClient
        .from("events")
        .select("id, name, date, type")
        .order("date", { ascending: true });

    if (error) {

        console.error("Erro ao carregar eventos:", error);
        throw error;

    }

    // IMPORTAR EVENTOS LOCAIS SE A NUVEM ESTIVER VAZIA

    if ((!data || data.length === 0) && events.length > 0) {

        const importEvents = confirm(
            "Encontrámos eventos guardados neste navegador. Queres importá-los para a tua conta?"
        );

        if (importEvents) {

            const eventsToImport = events.map(event => ({
                name: event.name,
                date: event.date,
                type: event.type
            }));

            const { data: importedEvents, error: importError } =
                await supabaseClient
                    .from("events")
                    .insert(eventsToImport)
                    .select("id, name, date, type");

            if (importError) {

                console.error("Erro ao importar eventos:", importError);
                throw importError;

            }

            events = importedEvents || [];

        } else {

            events = [];

        }

    } else {

        events = data || [];

    }

    localStorage.removeItem("mikes-events");

    updateEvents();
    updateDashboard();

}


// ADICIONAR EVENTO

addEventButton.addEventListener("click", async function() {

    const name = eventName.value.trim();
    const date = eventDate.value;
    const type = eventType.value;

    if (!name || !date) {

        alert("Preenche o nome e a data do evento.");
        return;

    }

    const todayString = getLocalDateString(new Date());

    if (date < todayString) {

        alert("A data não pode estar no passado.");
        return;

    }

    const { data: newEvent, error } = await supabaseClient
        .from("events")
        .insert({
            name: name,
            date: date,
            type: type
        })
        .select("id, name, date, type")
        .single();

    if (error) {

        console.error("Erro ao adicionar evento:", error);
        alert("Não foi possível guardar o evento.");
        return;

    }

    events.push(newEvent);

    // Selecionar automaticamente a data do novo evento

    selectedCalendarDate = date;

    const newDate = parseLocalDate(date);

    displayedCalendarMonth = new Date(
        newDate.getFullYear(),
        newDate.getMonth(),
        1
    );

    updateEvents();
    updateDashboard();

    eventName.value = "";
    eventDate.value = "";

});


// =====================================
// PRÓXIMOS EVENTOS
// =====================================

function updateUpcomingEvents() {

    const list = document.getElementById("calendar-upcoming-list");
    const count = document.getElementById("calendar-upcoming-count");

    if (!list || !count) return;

    const today = getLocalDateString(new Date());

    const upcomingEvents = events
        .filter(event => event.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5);

    count.textContent =
        upcomingEvents.length +
        (upcomingEvents.length === 1 ? " evento" : " eventos");

    list.innerHTML = "";

    if (upcomingEvents.length === 0) {
        list.innerHTML = "<p>Não existem próximos eventos.</p>";
        return;
    }

    upcomingEvents.forEach(event => {

        const date = parseLocalDate(event.date);

        const day = date.toLocaleDateString("pt-PT", {
            day: "2-digit"
        });

        const month = date.toLocaleDateString("pt-PT", {
            month: "short"
        });

        const formattedDate = date.toLocaleDateString("pt-PT", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

        const item = document.createElement("div");
        item.className = "calendar-upcoming-item";

        const dateElement = document.createElement("div");
        dateElement.className = "calendar-upcoming-date";

        const dayElement = document.createElement("strong");
        dayElement.textContent = day;

        const monthElement = document.createElement("small");
        monthElement.textContent = month;

        dateElement.append(dayElement, monthElement);

        const information = document.createElement("div");
        information.className = "calendar-upcoming-information";

        const name = document.createElement("strong");
        name.textContent = event.name;

        const details = document.createElement("small");
        details.textContent = `${event.type} · ${formattedDate}`;

        information.append(name, details);

        item.append(dateElement, information);

        list.appendChild(item);

    });

}

// =====================================
// PRÓXIMOS EVENTOS
// =====================================

function updateUpcomingEvents() {

    const upcomingList = document.getElementById("calendar-upcoming-list");
    const upcomingCount = document.getElementById("calendar-upcoming-count");

    if (!upcomingList || !upcomingCount) return;

    // Obter a data atual
    const today = getLocalDateString(new Date());

    // Filtrar eventos de hoje em diante e ordenar por data
    const upcomingEvents = events
        .filter(event => event.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5);

    // Atualizar contador
    upcomingCount.textContent =
        upcomingEvents.length === 1
            ? "1 evento"
            : `${upcomingEvents.length} eventos`;

    // Caso não existam eventos
    if (upcomingEvents.length === 0) {
        upcomingList.innerHTML = `
            <p>Não existem próximos eventos.</p>
        `;
        return;
    }

    // Construir a lista
    upcomingList.innerHTML = "";

    upcomingEvents.forEach(event => {

        const date = parseLocalDate(event.date);

        const day = date.getDate();

        const month = new Intl.DateTimeFormat("pt-PT", {
            month: "short"
        }).format(date).replace(".", "");

        const item = document.createElement("div");
        item.className = "calendar-upcoming-item";

        const dateBox = document.createElement("div");
        dateBox.className = "calendar-upcoming-date";

        const dayNumber = document.createElement("strong");
        dayNumber.textContent = day;

        const monthName = document.createElement("small");
        monthName.textContent = month;

        dateBox.append(dayNumber, monthName);

        const information = document.createElement("div");
        information.className = "calendar-upcoming-information";

        const eventName = document.createElement("strong");
        eventName.textContent = event.name;

        const eventDetails = document.createElement("small");
        eventDetails.textContent = event.type || "Evento";

        information.append(eventName, eventDetails);

        item.append(dateBox, information);

        upcomingList.appendChild(item);
    });
}


// ATUALIZAR O CALENDÁRIO E A AGENDA

function updateEvents() {

    updateCalendar();
    updateUpcomingEvents();

}


// DESENHAR CALENDÁRIO MENSAL

function updateCalendar() {

    if (!calendarDays) return;

    const year = displayedCalendarMonth.getFullYear();
    const month = displayedCalendarMonth.getMonth();

    const monthName = displayedCalendarMonth.toLocaleDateString("pt-PT", {
        month: "long",
        year: "numeric"
    });

    calendarMonthLabel.textContent =
        monthName.charAt(0).toUpperCase() + monthName.slice(1);


    // PRIMEIRO DIA DO MÊS

    const firstDay = new Date(year, month, 1);

    // Ajustar para começar na segunda-feira

    const startingDay = (firstDay.getDay() + 6) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const previousMonthDays = new Date(year, month, 0).getDate();

    const todayString = getLocalDateString(new Date());

    calendarDays.innerHTML = "";


    // GERAR 42 CÉLULAS PARA MANTER A GRELHA ESTÁVEL

    for (let i = 0; i < 42; i++) {

        let dayNumber;
        let cellDate;
        let isCurrentMonth = true;

        if (i < startingDay) {

            dayNumber = previousMonthDays - startingDay + i + 1;

            cellDate = getLocalDateString(
                new Date(year, month - 1, dayNumber)
            );

            isCurrentMonth = false;

        } else if (i >= startingDay + daysInMonth) {

            dayNumber = i - startingDay - daysInMonth + 1;

            cellDate = getLocalDateString(
                new Date(year, month + 1, dayNumber)
            );

            isCurrentMonth = false;

        } else {

            dayNumber = i - startingDay + 1;

            cellDate = getLocalDateString(
                new Date(year, month, dayNumber)
            );

        }


        // CRIAR CÉLULA

        const dayButton = document.createElement("button");

        dayButton.type = "button";
        dayButton.className = "calendar-day";

        dayButton.setAttribute("aria-label", formatCalendarDate(cellDate));

        if (!isCurrentMonth) {
            dayButton.classList.add("outside-month");
        }

        if (cellDate === todayString) {
            dayButton.classList.add("is-today");
        }

        if (cellDate === selectedCalendarDate) {
            dayButton.classList.add("is-selected");
        }


        // NÚMERO DO DIA

        const number = document.createElement("span");

        number.className = "calendar-day-number";
        number.textContent = dayNumber;

        dayButton.appendChild(number);


        // INDICADORES DE EVENTOS

        const indicators = document.createElement("div");

        indicators.className = "calendar-day-indicators";

        const dayEvents = events.filter(event => event.date === cellDate);

        const dayTasks = tasks.filter(task =>
            task.date === cellDate && !task.completed
        );

        dayEvents.slice(0, 3).forEach(event => {

            const dot = document.createElement("i");

            dot.className = "calendar-dot " + getEventIndicatorClass(event.type);

            indicators.appendChild(dot);

        });

        if (dayTasks.length > 0) {

            const taskDot = document.createElement("i");

            taskDot.className = "calendar-dot task-indicator";

            indicators.appendChild(taskDot);

        }

        dayButton.appendChild(indicators);


        // SELECIONAR DIA

        dayButton.addEventListener("click", function() {

            selectedCalendarDate = cellDate;

            const selectedDate = parseLocalDate(cellDate);

            displayedCalendarMonth = new Date(
                selectedDate.getFullYear(),
                selectedDate.getMonth(),
                1
            );

            updateCalendar();

        });

        calendarDays.appendChild(dayButton);

    }


    // ATUALIZAR A AGENDA DO DIA SELECIONADO

    updateCalendarAgenda();

}


// IDENTIFICAR TIPO DE EVENTO

function getEventIndicatorClass(type) {

    const classes = {
        "Teste": "event-test",
        "Trabalho": "event-work",
        "Apresentação": "event-presentation",
        "Outro": "event-other"
    };

    return classes[type] || "event-other";

}


// ATUALIZAR A AGENDA DIÁRIA

function updateCalendarAgenda() {

    if (!eventList) return;

    calendarSelectedDate.textContent = formatCalendarDate(selectedCalendarDate);

    const selectedEvents = events
        .filter(event => event.date === selectedCalendarDate)
        .sort((a, b) => a.name.localeCompare(b.name));

    const selectedTasks = tasks
        .filter(task => task.date === selectedCalendarDate)
        .sort((a, b) => a.name.localeCompare(b.name));

    const totalItems = selectedEvents.length + selectedTasks.length;

    calendarDayCount.textContent =
        totalItems + (totalItems === 1 ? " elemento" : " elementos");

    eventList.innerHTML = "";


    if (totalItems === 0) {

        eventList.textContent = "Não tens eventos ou tarefas para este dia.";

        return;

    }


    // MOSTRAR EVENTOS

    selectedEvents.forEach(event => {

        const item = document.createElement("div");

        item.className = "calendar-agenda-item";

        const indicator = document.createElement("i");

        indicator.className =
            "calendar-agenda-dot " + getEventIndicatorClass(event.type);

        const information = document.createElement("div");

        information.className = "calendar-agenda-information";

        const name = document.createElement("strong");

        name.textContent = event.name;

        const details = document.createElement("small");

        details.textContent = event.type;

        information.append(name, details);

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Eliminar";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", async function() {

            if (!confirm("Queres eliminar este evento?")) return;

            const { error } = await supabaseClient
                .from("events")
                .delete()
                .eq("id", event.id);

            if (error) {

                console.error("Erro ao eliminar evento:", error);
                alert("Não foi possível eliminar o evento.");
                return;

            }

            events = events.filter(item => item.id !== event.id);

            updateEvents();
            updateDashboard();

        });

        item.append(indicator, information, deleteButton);

        eventList.appendChild(item);

    });


    // MOSTRAR TAREFAS

    selectedTasks.forEach(task => {

        const item = document.createElement("div");

        item.className = "calendar-agenda-item";

        const indicator = document.createElement("i");

        indicator.className = "calendar-agenda-dot task-indicator";

        const information = document.createElement("div");

        information.className = "calendar-agenda-information";

        const name = document.createElement("strong");

        name.textContent = task.name;

        const details = document.createElement("small");

        details.textContent = "Tarefa · " + task.priority;

        information.append(name, details);

        item.append(indicator, information);

        eventList.appendChild(item);

    });

}


// NAVEGAR ENTRE MESES

calendarPrevMonth.addEventListener("click", function() {

    displayedCalendarMonth.setMonth(
        displayedCalendarMonth.getMonth() - 1
    );

    updateCalendar();

});


calendarNextMonth.addEventListener("click", function() {

    displayedCalendarMonth.setMonth(
        displayedCalendarMonth.getMonth() + 1
    );

    updateCalendar();

});


// VOLTAR AO DIA ATUAL

calendarTodayButton.addEventListener("click", function() {

    const today = new Date();

    selectedCalendarDate = getLocalDateString(today);

    displayedCalendarMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    updateCalendar();

});


// CRIAR EVENTO A PARTIR DO CALENDÁRIO

calendarAddEventButton.addEventListener("click", function() {

    openQuickAddForm("event");

    const quickEventDate = document.getElementById("quick-event-date");

    if (quickEventDate) {
        quickEventDate.value = selectedCalendarDate;
    }

});







// =====================================
// DASHBOARD INTELIGENTE
// =====================================

function updateDashboard() {

    // MÉDIA ATUAL

    const averageElement = document.getElementById("dashboard-average");

    if (grades.length > 0) {
        const totalWeight = grades.reduce(
            (sum, grade) => sum + Number(grade.weight || 1), 0
        );

        const weightedTotal = grades.reduce(
            (sum, grade) =>
                sum + Number(grade.grade) * Number(grade.weight || 1), 0
        );

        const average = weightedTotal / totalWeight;

        averageElement.textContent = average.toFixed(1) + " valores";
    } else {
        averageElement.textContent = "--";
    }


    // PRÓXIMO EVENTO

    const today = new Date();
    const todayString =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    const upcomingEvents = events
        .filter(event => event.date >= todayString)
        .sort((a, b) => a.date.localeCompare(b.date));

    const nextEvent = upcomingEvents[0];

    document.getElementById("dashboard-next-test").textContent =
        nextEvent ? nextEvent.name : "--";

    document.getElementById("dashboard-next-date").textContent =
        nextEvent
            ? new Date(nextEvent.date + "T12:00:00").toLocaleDateString("pt-PT") +
              " · " + nextEvent.type
            : "Sem eventos agendados";


    // TAREFAS PENDENTES

    const pendingTasks = tasks.filter(task => !task.completed).length;

    document.getElementById("dashboard-pending-tasks").textContent =
        pendingTasks;


    // OBJETIVOS CONCLUÍDOS

    const completedGoals = goals.filter(goal => goal.completed).length;

    document.getElementById("dashboard-completed-goals").textContent =
        completedGoals + "/" + goals.length;


    // HORAS TOTAIS DE ESTUDO

    const totalStudySeconds = studySessions.reduce(
        (total, session) => total + session.duration, 0
    );

    document.getElementById("dashboard-study-hours").textContent =
        (totalStudySeconds / 3600).toFixed(1) + " h";


    // HORAS DE ESTUDO ESTA SEMANA

    const monday = new Date();
    monday.setHours(0, 0, 0, 0);

    const dayOfWeek = monday.getDay();

    monday.setDate(
        monday.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)
    );

    const weeklySeconds = studySessions.reduce((total, session) => {
        const sessionDate = new Date(session.date);

        if (sessionDate >= monday && sessionDate <= today) {
            return total + session.duration;
        }

        return total;
    }, 0);

    document.getElementById("dashboard-week-hours").textContent =
        (weeklySeconds / 3600).toFixed(1) + " h";


    // AULAS DE HOJE

    const dayNames = [
        "Domingo",
        "Segunda-feira",
        "Terça-feira",
        "Quarta-feira",
        "Quinta-feira",
        "Sexta-feira",
        "Sábado"
    ];

    const todayName = dayNames[today.getDay()];

    const todayLessons = lessons
        .filter(lesson => lesson.day === todayName)
        .sort((a, b) => a.start.localeCompare(b.start));

    document.getElementById("dashboard-today-lessons").textContent =
        todayLessons.length;

    document.getElementById("dashboard-today-subjects").textContent =
        todayLessons.length > 0
            ? todayLessons.map(lesson => lesson.subject).join(", ")
            : "Sem aulas registadas";
    
    
   updateNotifications();
   updateDashboardCharts();
}


function updateDashboardCharts() {
    const gradeChart = document.getElementById("grade-chart");
    const studyChart = document.getElementById("study-chart");

    if (!gradeChart || !studyChart) return;

    // GRÁFICO 1 — MÉDIA POR DISCIPLINA

    const subjectGrades = {};

    grades.forEach(grade => {
        if (!subjectGrades[grade.name]) {
            subjectGrades[grade.name] = {
                total: 0,
                weight: 0
            };
        }

        subjectGrades[grade.name].total +=
            Number(grade.grade) * Number(grade.weight);

        subjectGrades[grade.name].weight +=
            Number(grade.weight);
    });

    gradeChart.innerHTML = "";

    const subjects = Object.entries(subjectGrades)
        .map(([subject, data]) => ({
            subject,
            average: data.total / data.weight
        }))
        .sort((a, b) => b.average - a.average);

    if (subjects.length === 0) {
        gradeChart.textContent = "Ainda não existem classificações.";
    } else {
        subjects.forEach(item => {
            const row = document.createElement("div");
            row.className = "chart-row";

            const label = document.createElement("div");
            label.className = "chart-label";
            label.textContent = item.subject;

            const track = document.createElement("div");
            track.className = "chart-track";

            const bar = document.createElement("div");
            bar.className = "chart-bar grade-bar";
            bar.style.width = `${Math.max(0, Math.min(100, item.average / 20 * 100))}%`;

            const value = document.createElement("span");
            value.className = "chart-value";
            value.textContent = item.average.toFixed(1).replace(".", ",") + "/20";

            track.appendChild(bar);
            row.append(label, track, value);
            gradeChart.appendChild(row);
        });
    }

    // GRÁFICO 2 — TEMPO DE ESTUDO

    const subjectTime = {};

    studySessions.forEach(session => {
        const subject = session.subject || "Sem disciplina";

        subjectTime[subject] =
            (subjectTime[subject] || 0) + Number(session.duration);
    });

    studyChart.innerHTML = "";

    const studySubjects = Object.entries(subjectTime)
        .sort((a, b) => b[1] - a[1]);

    const maxTime = studySubjects.length > 0
        ? studySubjects[0][1]
        : 0;

    if (studySubjects.length === 0) {
        studyChart.textContent = "Ainda não existem sessões de estudo.";
    } else {
        studySubjects.forEach(([subject, duration]) => {
            const hours = duration / 3600;

            const row = document.createElement("div");
            row.className = "chart-row";

            const label = document.createElement("div");
            label.className = "chart-label";
            label.textContent = subject;

            const track = document.createElement("div");
            track.className = "chart-track";

            const bar = document.createElement("div");
            bar.className = "chart-bar study-bar";
            bar.style.width = `${duration / maxTime * 100}%`;

            const value = document.createElement("span");
            value.className = "chart-value";
            value.textContent = hours.toFixed(1).replace(".", ",") + " h";

            track.appendChild(bar);
            row.append(label, track, value);
            studyChart.appendChild(row);
        });
    }
}

// =====================================
// CENTRO DE NOTIFICAÇÕES
// =====================================

function updateNotifications() {
    const notificationList =
        document.getElementById("dashboard-notifications");

    const notificationCount =
        document.getElementById("dashboard-notification-count");

    if (!notificationList || !notificationCount) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const notifications = [];

    function daysUntil(dateString) {
        const date = new Date(dateString + "T00:00:00");
        return Math.round((date - today) / 86400000);
    }

    // EVENTOS PRÓXIMOS

    events.forEach(event => {
        const days = daysUntil(event.date);

        if (days >= 0 && days <= 7) {
            notifications.push({
                message: days === 0
                    ? `${event.name} é hoje!`
                    : `${event.name} — daqui a ${days} dia(s)`,
                type: "event"
            });
        }
    });

    // TAREFAS ATRASADAS OU PRÓXIMAS

    tasks.forEach(task => {
        if (task.completed || !task.date) return;

        const days = daysUntil(task.date);

        if (days < 0) {
            notifications.push({
                message: `${task.name} — prazo ultrapassado`,
                type: "urgent"
            });
        } else if (days <= 2) {
            notifications.push({
                message: `${task.name} — prazo ${days === 0 ? "hoje" : "daqui a " + days + " dia(s)"}`,
                type: "task"
            });
        }
    });

    // OBJETIVOS ATRASADOS

    goals.forEach(goal => {
        if (goal.completed || !goal.date) return;

        if (daysUntil(goal.date) < 0) {
            notifications.push({
                message: `${goal.name} — objetivo fora do prazo`,
                type: "urgent"
            });
        }
    });

    notificationList.innerHTML = "";

    notificationCount.textContent =
        notifications.length + (notifications.length === 1 ? " aviso" : " avisos");

    if (notifications.length === 0) {
        notificationList.textContent = "Não tens avisos. Tudo em dia!";
        return;
    }

    notifications.forEach(notification => {
        const item = document.createElement("div");

        item.className = "notification-item " + notification.type;
        item.textContent = notification.message;

        notificationList.appendChild(item);
    });
}

// =====================================
// SISTEMA DE TAREFAS
// =====================================

const taskName = document.getElementById("task-name");
const taskDate = document.getElementById("task-date");
const taskPriority = document.getElementById("task-priority");
const addTaskButton = document.getElementById("add-task");
const taskList = document.getElementById("task-list");
const taskFilter = document.getElementById("task-filter");

let tasks = [];

try {
    const savedTasks = JSON.parse(localStorage.getItem("mikes-tasks"));
    tasks = Array.isArray(savedTasks) ? savedTasks : [];
} catch (error) {
    console.error("Erro ao carregar tarefas:", error);
}

// CARREGAR TAREFAS DO SUPABASE

async function loadTasksFromSupabase() {

    const { data, error } = await supabaseClient
        .from("tasks")
        .select("id, name, date, priority, completed")
        .order("id", { ascending: true });

    if (error) {
        console.error("Erro ao carregar tarefas:", error);
        throw error;
    }

    // SE A NUVEM ESTIVER VAZIA, VERIFICAR TAREFAS LOCAIS

    if ((!data || data.length === 0) && tasks.length > 0) {

        const importTasks = confirm(
            "Encontrámos tarefas guardadas neste navegador. Queres importá-las para a tua conta?"
        );

        if (importTasks) {

            const tasksToImport = tasks.map(task => ({
                name: task.name,
                date: task.date || null,
                priority: task.priority,
                completed: task.completed
            }));

            const { data: importedTasks, error: importError } = await supabaseClient
                .from("tasks")
                .insert(tasksToImport)
                .select("id, name, date, priority, completed");

            if (importError) {
                console.error("Erro ao importar tarefas:", importError);
                throw importError;
            }

            tasks = importedTasks || [];

        } else {
            tasks = [];
        }

    } else {
        tasks = data || [];
    }

    localStorage.removeItem("mikes-tasks");

    updateTasks();
    updateDashboard();

    console.log("Tarefas sincronizadas com o Supabase!");
}

// ADICIONAR TAREFA

addTaskButton.addEventListener("click", async function() {

    const name = taskName.value.trim();
    const date = taskDate.value;
    const priority = taskPriority.value;

    if (name === "") {
        alert("Escreve o nome da tarefa.");
        return;
    }

    const { data: newTask, error } = await supabaseClient
        .from("tasks")
        .insert({
            name: name,
            date: date || null,
            priority: priority,
            completed: false
        })
        .select("id, name, date, priority, completed")
        .single();

    if (error) {
        console.error("Erro ao adicionar tarefa:", error);
        alert("Não foi possível guardar a tarefa.");
        return;
    }

    tasks.push(newTask);

    updateTasks();
    updateDashboard();

    taskName.value = "";
    taskDate.value = "";
    taskPriority.value = "Média";

});

// =====================================
// SISTEMA DE OBJETIVOS
// =====================================

const goalName = document.getElementById("goal-name");
const goalCategory = document.getElementById("goal-category");
const goalDate = document.getElementById("goal-date");
const addGoalButton = document.getElementById("add-goal");
const goalList = document.getElementById("goal-list");

let goals = [];

try {
    const savedGoals = JSON.parse(localStorage.getItem("mikes-goals"));
    goals = Array.isArray(savedGoals) ? savedGoals : [];
} catch (error) {
    console.error("Erro ao carregar objetivos:", error);
}


// CARREGAR OBJETIVOS DO SUPABASE

async function loadGoalsFromSupabase() {

    const { data, error } = await supabaseClient
        .from("goals")
        .select("id, name, category, date, completed")
        .order("id", { ascending: true });

    if (error) {
        console.error("Erro ao carregar objetivos:", error);
        throw error;
    }

    if ((!data || data.length === 0) && goals.length > 0) {

        const importGoals = confirm(
            "Encontrámos objetivos guardados neste navegador. Queres importá-los para a tua conta?"
        );

        if (importGoals) {

            const goalsToImport = goals.map(goal => ({
                name: goal.name,
                category: goal.category,
                date: goal.date || null,
                completed: goal.completed
            }));

            const { data: importedGoals, error: importError } =
                await supabaseClient
                    .from("goals")
                    .insert(goalsToImport)
                    .select("id, name, category, date, completed");

            if (importError) {
                console.error("Erro ao importar objetivos:", importError);
                throw importError;
            }

            goals = importedGoals || [];

        } else {
            goals = [];
        }

    } else {
        goals = data || [];
    }

    localStorage.removeItem("mikes-goals");

    updateGoals();
    updateDashboard();

    console.log("Objetivos sincronizados com o Supabase!");
}


// CRIAR OBJETIVO

// CRIAR OBJETIVO

addGoalButton.addEventListener("click", async function() {

    const name = goalName.value.trim();

    if (name === "") {
        alert("Escreve o teu objetivo.");
        return;
    }

    const { data: newGoal, error } = await supabaseClient
        .from("goals")
        .insert({
            name: name,
            category: goalCategory.value,
            date: goalDate.value || null,
            completed: false
        })
        .select("id, name, category, date, completed")
        .single();

    if (error) {
        console.error("Erro ao criar objetivo:", error);
        alert("Não foi possível guardar o objetivo.");
        return;
    }

    goals.push(newGoal);

    updateGoals();
    updateDashboard();

    goalName.value = "";
    goalDate.value = "";
    goalCategory.value = "Académico";
});

// ATUALIZAR OBJETIVOS

function updateGoals() {
    goalList.innerHTML = "";

    if (goals.length === 0) {
        goalList.innerHTML = "<p>Ainda não criaste objetivos.</p>";
    }

    goals.forEach(goal => {
        const item = document.createElement("div");
        item.className = "grade-item";

        const formattedDate = goal.date
            ? new Date(goal.date + "T12:00:00").toLocaleDateString("pt-PT")
            : "Sem prazo";

        item.innerHTML = `
            <div class="goal-information">
                <strong>${escapeGoalText(goal.name)}</strong>
                <small>${escapeGoalText(goal.category)}</small>
                <small>Data-limite: ${formattedDate}</small>
                <small>${goal.completed ? "Concluído" : "Por concluir"}</small>
            </div>

            <div class="goal-actions">
                <button class="goal-complete">
                    ${goal.completed ? "Reabrir" : "Concluir"}
                </button>

                <button class="goal-delete">Apagar</button>
            </div>
        `;

        item.querySelector(".goal-complete").addEventListener("click", async function() {

            const newStatus = !goal.completed;

            const { error } = await supabaseClient
                .from("goals")
                .update({ completed: newStatus })
                .eq("id", goal.id);

            if (error) {
                console.error("Erro ao atualizar objetivo:", error);
                alert("Não foi possível atualizar o objetivo.");
                return;
            }

            goal.completed = newStatus;

            updateGoals();
            updateDashboard();
        });

        item.querySelector(".goal-delete").addEventListener("click", async function() {

            if (!confirm("Queres apagar este objetivo?")) return;

            const { error } = await supabaseClient
                .from("goals")
                .delete()
                .eq("id", goal.id);

            if (error) {
                console.error("Erro ao eliminar objetivo:", error);
                alert("Não foi possível eliminar o objetivo.");
                return;
            }

            goals = goals.filter(g => g.id !== goal.id);

            updateGoals();
            updateDashboard();
        });

        goalList.appendChild(item);
    });

    updateGoalProgress();
}

// ATUALIZAR PROGRESSO

function updateGoalProgress() {
    const total = goals.length;
    const completed = goals.filter(goal => goal.completed).length;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("goal-progress-text").textContent =
        percentage + "% concluído";

    document.getElementById("goal-count").textContent =
        completed + "/" + total + " objetivos";

    document.getElementById("goal-progress-fill").style.width =
        percentage + "%";
}

// PROTEGER TEXTO INSERIDO

function escapeGoalText(text) {
    return text.replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

// INICIALIZAR

updateGoals();

// =====================================
// SISTEMA DE HORÁRIO
// =====================================

const scheduleSubject = document.getElementById("schedule-subject");
const scheduleDay = document.getElementById("schedule-day");
const scheduleStart = document.getElementById("schedule-start");
const scheduleEnd = document.getElementById("schedule-end");
const scheduleRoom = document.getElementById("schedule-room");
const addLessonButton = document.getElementById("add-lesson");
const scheduleList = document.getElementById("schedule-list");

const weekDays = [
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado"
];

let lessons = [];

try {
    const savedLessons = JSON.parse(localStorage.getItem("mikes-schedule"));
    lessons = Array.isArray(savedLessons) ? savedLessons : [];
} catch (error) {
    console.error("Erro ao carregar horário:", error);
}

// CARREGAR HORÁRIO DO SUPABASE

async function loadScheduleFromSupabase() {

    const { data, error } = await supabaseClient
        .from("lessons")
        .select("id, subject, day, start, end, room")
        .order("id", { ascending: true });

    if (error) {
        console.error("Erro ao carregar horário:", error);
        throw error;
    }

    // IMPORTAR AULAS LOCAIS SE A NUVEM ESTIVER VAZIA

    if ((!data || data.length === 0) && lessons.length > 0) {

        const importLessons = confirm(
            "Encontrámos aulas guardadas neste navegador. Queres importá-las para a tua conta?"
        );

        if (importLessons) {

            const lessonsToImport = lessons.map(lesson => ({
                subject: lesson.subject,
                day: lesson.day,
                start: lesson.start,
                end: lesson.end,
                room: lesson.room || null
            }));

            const { data: importedLessons, error: importError } =
                await supabaseClient
                    .from("lessons")
                    .insert(lessonsToImport)
                    .select("id, subject, day, start, end, room");

            if (importError) {
                console.error("Erro ao importar aulas:", importError);
                throw importError;
            }

            lessons = importedLessons || [];

        } else {
            lessons = [];
        }

    } else {
        lessons = data || [];
    }

    localStorage.removeItem("mikes-schedule");

    updateSchedule();
    updateDashboard();

    console.log("Horário sincronizado com o Supabase!");
}



// =====================================
// ADICIONAR E EDITAR AULAS
// =====================================

let editingLessonId = null;

const cancelEditLessonButton = document.getElementById("cancel-edit-lesson");

// CANCELAR EDIÇÃO

function resetLessonForm() {
    editingLessonId = null;

    scheduleSubject.value = "";
    scheduleStart.value = "";
    scheduleEnd.value = "";
    scheduleRoom.value = "";

    addLessonButton.textContent = "Adicionar aula";

    if (cancelEditLessonButton) {
        cancelEditLessonButton.hidden = true;
    }
}

if (cancelEditLessonButton) {
    cancelEditLessonButton.addEventListener("click", resetLessonForm);
}

// ADICIONAR OU GUARDAR ALTERAÇÕES

addLessonButton.addEventListener("click", async function() {

    const subject = scheduleSubject.value.trim();
    const day = scheduleDay.value;
    const start = scheduleStart.value;
    const end = scheduleEnd.value;
    const room = scheduleRoom.value.trim();

    if (!subject || !start || !end) {
        alert("Preenche a disciplina e os horários.");
        return;
    }

    if (!weekDays.includes(day)) {
        alert("Seleciona um dia válido.");
        return;
    }

    if (start >= end) {
        alert("A hora de fim tem de ser posterior à hora de início.");
        return;
    }

    // IMPEDIR SOBREPOSIÇÃO DE AULAS

    const overlaps = lessons.some(lesson =>
        lesson.day === day &&
        String(lesson.id) !== String(editingLessonId) &&
        start < lesson.end &&
        end > lesson.start
    );

    if (overlaps) {
        alert("Já tens uma aula marcada nesse intervalo.");
        return;
    }

    const lessonData = {
        subject,
        day,
        start,
        end,
        room: room || null
    };

    // EDITAR AULA EXISTENTE

    if (editingLessonId !== null) {

        const { data: updatedLesson, error } = await supabaseClient
            .from("lessons")
            .update(lessonData)
            .eq("id", editingLessonId)
            .select("id, subject, day, start, end, room")
            .single();

        if (error) {
            console.error("Erro ao editar aula:", error);
            alert("Não foi possível atualizar a aula.");
            return;
        }

        lessons = lessons.map(lesson =>
            String(lesson.id) === String(editingLessonId)
                ? updatedLesson
                : lesson
        );

        resetLessonForm();

        updateSchedule();
        updateDashboard();

        return;
    }

    // ADICIONAR NOVA AULA

    const { data: newLesson, error } = await supabaseClient
        .from("lessons")
        .insert(lessonData)
        .select("id, subject, day, start, end, room")
        .single();

    if (error) {
        console.error("Erro ao adicionar aula:", error);
        alert("Não foi possível guardar a aula.");
        return;
    }

    lessons.push(newLesson);

    resetLessonForm();

    updateSchedule();
    updateDashboard();
});


// MOSTRAR HORÁRIO

function updateSchedule() {
    if (!scheduleList) return;

    scheduleList.innerHTML = "";

    weekDays.forEach((day, index) => {
        const dayLessons = lessons
            .filter(lesson => lesson.day === day)
            .sort((a, b) => a.start.localeCompare(b.start));

        const dayColumn = document.createElement("div");
        dayColumn.className = "schedule-day-column";

        const todayIndex = new Date().getDay() - 1;
        if (index === todayIndex) {
            dayColumn.classList.add("schedule-today");
        }

        const heading = document.createElement("div");
        heading.className = "schedule-day-heading";

        const dayName = document.createElement("span");
        dayName.textContent = day;

        const count = document.createElement("small");
        count.textContent = dayLessons.length === 1
            ? "1 aula"
            : `${dayLessons.length} aulas`;

        heading.append(dayName, count);
        dayColumn.appendChild(heading);

        const lessonList = document.createElement("div");
        lessonList.className = "schedule-day-lessons";

        if (dayLessons.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "Sem aulas";
            empty.className = "schedule-empty";
            lessonList.appendChild(empty);
        }

        dayLessons.forEach(lesson => {
            const lessonCard = document.createElement("div");
            lessonCard.className = "schedule-lesson-card";

            const time = document.createElement("span");
            time.className = "schedule-lesson-time";
            time.textContent = `${lesson.start} – ${lesson.end}`;

            const subject = document.createElement("strong");
            subject.className = "schedule-lesson-subject";
            subject.textContent = lesson.subject;

            const room = document.createElement("small");
            room.className = "schedule-lesson-room";
            room.textContent = lesson.room
                ? `Sala ${lesson.room}`
                : "Sala não indicada";

            const actions = document.createElement("div");
            actions.className = "schedule-lesson-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Editar";
            editButton.className = "schedule-edit-button";
            editButton.addEventListener("click", function() {
                editingLessonId = lesson.id;
                scheduleSubject.value = lesson.subject;
                scheduleDay.value = lesson.day;
                scheduleStart.value = lesson.start;
                scheduleEnd.value = lesson.end;
                scheduleRoom.value = lesson.room || "";
                addLessonButton.textContent = "Guardar alterações";

                if (cancelEditLessonButton) {
                    cancelEditLessonButton.hidden = false;
                }

                document.getElementById("schedule-subject")?.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
                scheduleSubject.focus();
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Apagar";
            deleteButton.className = "schedule-delete-button";
            deleteButton.addEventListener("click", async function() {
                if (!confirm(`Apagar a aula de ${lesson.subject}?`)) return;

                const { error } = await supabaseClient
                    .from("lessons")
                    .delete()
                    .eq("id", lesson.id);

                if (error) {
                    console.error("Erro ao eliminar aula:", error);
                    alert("Não foi possível eliminar a aula.");
                    return;
                }

                lessons = lessons.filter(item => String(item.id) !== String(lesson.id));
                if (String(editingLessonId) === String(lesson.id)) {
                    resetLessonForm();
                }
                updateSchedule();
                updateDashboard();
            });

            actions.append(editButton, deleteButton);
            lessonCard.append(time, subject, room, actions);
            lessonList.appendChild(lessonCard);
        });

        dayColumn.appendChild(lessonList);
        scheduleList.appendChild(dayColumn);
    });

    updateScheduleInsights();
}


 // =====================================
 // ORDO — PAINEL INTELIGENTE DO HORÁRIO
 // =====================================

function formatScheduleDay(day) {
    return day.replace("-feira", "");
}


// CALCULAR HORÁRIOS E ESTATÍSTICAS

function updateScheduleInsights() {

    const now = new Date();

    const todayIndex = now.getDay() - 1;

    const currentElement = document.getElementById(
        "schedule-current-lesson"
    );

    const nextElement = document.getElementById(
        "schedule-next-lesson"
    );

    const weeklyHoursElement = document.getElementById(
        "schedule-weekly-hours"
    );

    const subjectCountElement = document.getElementById(
        "schedule-subject-count"
    );

    const subjectStatsElement = document.getElementById(
        "schedule-subject-stats"
    );

    const busiestElement = document.getElementById(
        "schedule-busiest-day"
    );

    const lightestElement = document.getElementById(
        "schedule-lightest-day"
    );

    if (
        !currentElement ||
        !nextElement ||
        !weeklyHoursElement ||
        !subjectCountElement ||
        !subjectStatsElement ||
        !busiestElement ||
        !lightestElement
    ) {
        return;
    }


    // AULA ATUAL E PRÓXIMA AULA

    let currentLesson = null;
    let nextLesson = null;

    for (let offset = 0; offset < 7; offset++) {

        const dayIndex = (now.getDay() + offset + 6) % 7;
        const day = weekDays[dayIndex];

        const dayLessons = lessons
            .filter(lesson => lesson.day === day)
            .sort((a, b) => a.start.localeCompare(b.start));

        dayLessons.forEach(lesson => {

            const startDate = new Date(now);
            const endDate = new Date(now);

            startDate.setDate(now.getDate() + offset);
            endDate.setDate(now.getDate() + offset);

            const [startHour, startMinute] = lesson.start
                .split(":")
                .map(Number);

            const [endHour, endMinute] = lesson.end
                .split(":")
                .map(Number);

            startDate.setHours(startHour, startMinute, 0, 0);
            endDate.setHours(endHour, endMinute, 0, 0);

            // AULA EM CURSO

            if (
                offset === 0 &&
                now >= startDate &&
                now < endDate
            ) {
                currentLesson = {
                    ...lesson,
                    endDate
                };
            }

            // PRÓXIMA AULA

            if (
                !nextLesson &&
                startDate > now
            ) {
                nextLesson = {
                    ...lesson,
                    startDate,
                    dayOffset: offset
                };
            }

        });

        if (nextLesson) break;
    }


    // MOSTRAR AULA ATUAL

    currentElement.innerHTML = "";

    if (currentLesson) {

        const subject = document.createElement("strong");
        subject.textContent = currentLesson.subject;

        const room = document.createElement("small");
        room.textContent = currentLesson.room
            ? `Sala ${currentLesson.room}`
            : "Sala não indicada";

        const remaining = document.createElement("small");

        const minutesRemaining = Math.ceil(
            (currentLesson.endDate - now) / 60000
        );

        remaining.textContent =
            `Termina dentro de ${minutesRemaining} min`;

        currentElement.append(subject, room, remaining);

    } else {

        const message = document.createElement("strong");
        message.textContent = "Não estás numa aula.";

        const description = document.createElement("small");
        description.textContent =
            "Consulta a tua próxima aula.";

        currentElement.append(message, description);
    }


    // MOSTRAR PRÓXIMA AULA

    nextElement.innerHTML = "";

    if (nextLesson) {

        const subject = document.createElement("strong");
        subject.textContent = nextLesson.subject;

        const day = document.createElement("small");

        day.textContent = nextLesson.dayOffset === 0
            ? "Hoje"
            : nextLesson.dayOffset === 1
                ? "Amanhã"
                : weekDays[
                    (now.getDay() + nextLesson.dayOffset + 6) % 7
                ];

        const time = document.createElement("small");
        time.textContent =
            `${nextLesson.start} – ${nextLesson.end}`;

        const minutesUntil = Math.ceil(
            (nextLesson.startDate - now) / 60000
        );

        const countdown = document.createElement("small");

        if (minutesUntil < 60) {
            countdown.textContent =
                `Começa dentro de ${minutesUntil} min`;
        } else {
            const hours = Math.floor(minutesUntil / 60);
            const minutes = minutesUntil % 60;

            countdown.textContent =
                `Começa dentro de ${hours} h ${minutes} min`;
        }

        nextElement.append(subject, day, time, countdown);

    } else {

        const message = document.createElement("strong");
        message.textContent = "Sem próximas aulas";

        nextElement.appendChild(message);
    }


    // ESTATÍSTICAS POR DIA

    const dailyHours = weekDays.map(day => {

        const totalMinutes = lessons
            .filter(lesson => lesson.day === day)
            .reduce((total, lesson) => {

                const [startHour, startMinute] =
                    lesson.start.split(":").map(Number);

                const [endHour, endMinute] =
                    lesson.end.split(":").map(Number);

                return total +
                    ((endHour * 60 + endMinute) -
                    (startHour * 60 + startMinute));

            }, 0);

        return {
            day,
            minutes: totalMinutes
        };
    });


    // TOTAL SEMANAL

    const totalMinutes = dailyHours.reduce(
        (total, day) => total + day.minutes,
        0
    );

    weeklyHoursElement.textContent =
        (totalMinutes / 60).toFixed(1) + " h";


    // NÚMERO DE DISCIPLINAS

    const subjects = [...new Set(
        lessons.map(lesson => lesson.subject.trim())
    )];

    subjectCountElement.textContent = subjects.length;


    // DISTRIBUIÇÃO POR DISCIPLINA

    subjectStatsElement.innerHTML = "";

    const subjectMinutes = {};

    lessons.forEach(lesson => {

        const [startHour, startMinute] =
            lesson.start.split(":").map(Number);

        const [endHour, endMinute] =
            lesson.end.split(":").map(Number);

        const duration =
            (endHour * 60 + endMinute) -
            (startHour * 60 + startMinute);

        subjectMinutes[lesson.subject] =
            (subjectMinutes[lesson.subject] || 0) + duration;
    });

    const sortedSubjects = Object.entries(subjectMinutes)
        .sort((a, b) => b[1] - a[1]);

    if (sortedSubjects.length === 0) {

        const empty = document.createElement("p");
        empty.textContent = "Ainda não existem aulas registadas.";

        subjectStatsElement.appendChild(empty);

    } else {

        sortedSubjects.forEach(([subject, minutes]) => {

            const percentage = totalMinutes > 0
                ? (minutes / totalMinutes) * 100
                : 0;

            const row = document.createElement("div");
            row.className = "schedule-subject-stat";

            const heading = document.createElement("div");
            heading.className = "schedule-subject-stat-heading";

            const name = document.createElement("strong");
            name.textContent = subject;

            const hours = document.createElement("small");
            hours.textContent = (minutes / 60).toFixed(1) + " h";

            heading.append(name, hours);

            const track = document.createElement("div");
            track.className = "schedule-stat-track";

            const fill = document.createElement("div");
            fill.className = "schedule-stat-fill";
            fill.style.width = percentage + "%";

            track.appendChild(fill);

            row.append(heading, track);
            subjectStatsElement.appendChild(row);
        });
    }


    // DIA MAIS OCUPADO E MAIS LEVE

    const daysWithLessons = dailyHours.filter(
        day => day.minutes > 0
    );

    if (daysWithLessons.length === 0) {

        busiestElement.textContent = "—";
        lightestElement.textContent = "—";

    } else {

        const busiest = [...daysWithLessons]
            .sort((a, b) => b.minutes - a.minutes)[0];

        const lightest = [...daysWithLessons]
            .sort((a, b) => a.minutes - b.minutes)[0];

        busiestElement.textContent =
            formatScheduleDay(busiest.day);

        lightestElement.textContent =
            formatScheduleDay(lightest.day);
    }
}


// ATUALIZAR OS INDICADORES AUTOMATICAMENTE

setInterval(updateScheduleInsights, 30000);


// INICIALIZAR

updateSchedule();

// ATUALIZAR LISTA

function updateTasks() {
    const filter = taskFilter.value;

    let filteredTasks = [...tasks];

    if (filter === "Pendentes") {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    }

    if (filter === "Concluídas") {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }

    // Ordenar por prazo
    filteredTasks.sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
    });

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
        taskList.innerHTML = "<p>Não existem tarefas nesta categoria.</p>";
    }

    filteredTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "grade-item";

        const formattedDate = task.date
            ? new Date(task.date + "T12:00:00").toLocaleDateString("pt-PT")
            : "Sem prazo";

        item.innerHTML = `
            <div class="task-information">
                <strong>${escapeTaskText(task.name)}</strong>
                <small>Prazo: ${formattedDate}</small>
                <small>Prioridade: ${escapeTaskText(String(task.priority ?? ""))}</small>
                <small>${task.completed ? "Concluída" : "Pendente"}</small>
            </div>

            <div class="task-actions">
                <button class="complete-task">
                    ${task.completed ? "Reabrir" : "Concluir"}
                </button>

                <button class="delete-task">
                    Apagar
                </button>
            </div>
        `;

        item.querySelector(".complete-task").addEventListener("click", async function() {

            const newStatus = !task.completed;

            const { error } = await supabaseClient
                .from("tasks")
                .update({ completed: newStatus })
                .eq("id", task.id);

            if (error) {
                console.error("Erro ao atualizar tarefa:", error);
                alert("Não foi possível atualizar a tarefa.");
                return;
            }

            task.completed = newStatus;

            updateTasks();
            updateDashboard();

        });

        item.querySelector(".delete-task").addEventListener("click", async function() {

            if (!confirm("Tens a certeza de que queres apagar esta tarefa?")) {
                return;
            }

            const { error } = await supabaseClient
                .from("tasks")
                .delete()
                .eq("id", task.id);

            if (error) {
                console.error("Erro ao eliminar tarefa:", error);
                alert("Não foi possível eliminar a tarefa.");
                return;
            }

            tasks = tasks.filter(t => t.id !== task.id);

            updateTasks();
            updateDashboard();

        });

        taskList.appendChild(item);
    });

    // Atualizar o Dashboard
    const pendingTasks = tasks.filter(task => !task.completed).length;
    const dashboardTasks = document.getElementById("dashboard-pending-tasks");

    if (dashboardTasks) {
        dashboardTasks.textContent = pendingTasks;
    }


    // Atualizar os indicadores de tarefas no calendário
    updateCalendar();
}



// PROTEGER TEXTO INSERIDO PELO UTILIZADOR

function escapeTaskText(text) {
    return text.replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

// FILTRO

taskFilter.addEventListener("change", updateTasks);

// =====================================
// PESQUISA GLOBAL
// =====================================

const globalSearchInput = document.getElementById("global-search-input");
const globalSearchResults = document.getElementById("global-search-results");

function searchGlobally() {
    const query = globalSearchInput.value.trim().toLowerCase();

    globalSearchResults.innerHTML = "";

    if (query.length === 0) {
        globalSearchResults.style.display = "none";
        return;
    }

    const results = [];

    // CLASSIFICAÇÕES
    grades.forEach(grade => {
        if  (String(grade.name || "").toLowerCase().includes(query)) {
            results.push({
                title: grade.name,
                description: `${grade.grade}/20 · ${grade.period}`,
                section: "notas",
                category: "Classificação"
            });
        }
    });

    // EVENTOS
    events.forEach(event => {
        if (
            String(event.name || "").toLowerCase().includes(query) ||
            String(event.type || "").toLowerCase().includes(query)
        ) {
            results.push({
                title: event.name,
                description: `${event.type} · ${event.date}`,
                section: "calendario",
                category: "Calendário"
            });
        }
    });

    // TAREFAS
    tasks.forEach(task => {
        if (String(task.name || "").toLowerCase().includes(query)) {
            results.push({
                title: task.name,
                description: `${task.priority} · ${task.completed ? "Concluída" : "Pendente"}`,
                section: "tarefas",
                category: "Tarefa"
            });
        }
    });

    // OBJETIVOS
    goals.forEach(goal => {
        if (
            String(goal.name || "").toLowerCase().includes(query) ||
            String(goal.category || "").toLowerCase().includes(query)
        ) {
            results.push({
                title: goal.name,
                description: `${goal.category} · ${goal.completed ? "Concluído" : "Por concluir"}`,
                section: "objetivos",
                category: "Objetivo"
            });
        }
    });

    // SESSÕES DE ESTUDO
    studySessions.forEach(session => {
        if (String(session.subject || "").toLowerCase().includes(query)) {
            results.push({
                title: session.subject,
                description: `Sessão de estudo · ${formatStudyTime(session.duration)}`,
                section: "estudo",
                category: "Estudo"
            });
        }
    });

    // AULAS
    lessons.forEach(lesson => {
        if (
            String(lesson.subject || "").toLowerCase().includes(query)||
            String(lesson.day || "").toLowerCase().includes(query)
        ) {
            results.push({
                title: lesson.subject,
                description: `${lesson.day} · ${lesson.start}–${lesson.end}`,
                section: "horario",
                category: "Horário"
            });
        }
    });

    // MOSTRAR RESULTADOS

    globalSearchResults.style.display = "flex";

    if (results.length === 0) {
        globalSearchResults.textContent = "Não foram encontrados resultados.";
        return;
    }

    results.slice(0, 10).forEach(result => {
        const button = document.createElement("button");
        button.className = "search-result";

        const title = document.createElement("strong");
        title.textContent = result.title;

        const description = document.createElement("small");
        description.textContent =
            `${result.category} · ${result.description}`;

        button.append(title, description);

        button.addEventListener("click", function() {
            const menuLink = document.querySelector(
                `.ordo-nav-link[href="#${result.section}"]`
            );

            if (menuLink) {
                menuLink.click();
            }

            globalSearchInput.value = "";
            globalSearchResults.style.display = "none";
        });

        globalSearchResults.appendChild(button);
    });
}

// PESQUISAR ENQUANTO ESCREVES

globalSearchInput.addEventListener("input", searchGlobally);

// ESCONDER RESULTADOS AO PREMIR ESCAPE

globalSearchInput.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        globalSearchInput.value = "";
        globalSearchResults.style.display = "none";
    }
});

// INICIALIZAR

updateTasks();

// =====================================
// SISTEMA DE ESTUDO
// =====================================

const studySubject = document.getElementById("study-subject");
const studyTimer = document.getElementById("study-timer");
const studyStart = document.getElementById("study-start");
const studyPause = document.getElementById("study-pause");
const studyFinish = document.getElementById("study-finish");
const studyStatus = document.getElementById("study-status");
const studyHistory = document.getElementById("study-history");

let studySessions = [];

try {
    const savedSessions = JSON.parse(
        localStorage.getItem("mikes-study-sessions")
    );

    studySessions = Array.isArray(savedSessions)
        ? savedSessions
        : [];
} catch (error) {
    console.error("Erro ao carregar sessões de estudo:", error);
}

// CARREGAR HISTÓRICO DO SUPABASE

async function loadStudySessionsFromSupabase() {

    const { data, error } = await supabaseClient
        .from("study_sessions")
        .select("id, subject, duration, date")
        .order("date", { ascending: false });

    if (error) {
        console.error("Erro ao carregar sessões:", error);
        throw error;
    }

    // IMPORTAR SESSÕES LOCAIS SE A NUVEM ESTIVER VAZIA

    if ((!data || data.length === 0) && studySessions.length > 0) {

        const importSessions = confirm(
            "Encontrámos sessões de estudo guardadas neste navegador. Queres importá-las para a tua conta?"
        );

        if (importSessions) {

            const sessionsToImport = studySessions.map(session => ({
                subject: session.subject,
                duration: session.duration,
                date: session.date
            }));

            const { data: importedSessions, error: importError } =
                await supabaseClient
                    .from("study_sessions")
                    .insert(sessionsToImport)
                    .select("id, subject, duration, date");

            if (importError) {
                console.error("Erro ao importar sessões:", importError);
                throw importError;
            }

            studySessions = importedSessions || [];

        } else {
            studySessions = [];
        }

    } else {
        studySessions = data || [];
    }

    localStorage.removeItem("mikes-study-sessions");

    updateStudyHistory();
    updateDashboard();

    console.log("Histórico de estudo sincronizado com o Supabase!");
}


let studyState = null;

try {
    const savedState = JSON.parse(
        localStorage.getItem("mikes-study-state")
    );

    if (
        savedState &&
        typeof savedState === "object" &&
        !Array.isArray(savedState)
    ) {
        studyState = savedState;
    }
} catch (error) {
    console.error("Erro ao carregar estado do temporizador:", error);
}

let studyInterval = null;

// CALCULAR TEMPO DECORRIDO

function getStudyElapsed() {
    if (!studyState) return 0;

    let elapsed = studyState.elapsedSeconds || 0;

    if (studyState.running && studyState.startedAt) {
        elapsed += (Date.now() - studyState.startedAt) / 1000;
    }

    return Math.floor(elapsed);
}

// FORMATAR TEMPO

function formatStudyTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(remainingSeconds).padStart(2, "0")
    ].join(":");
}

// GUARDAR ESTADO DO TEMPORIZADOR

function saveStudyState() {
    localStorage.setItem(
        "mikes-study-state",
        JSON.stringify(studyState)
    );
}

// ATUALIZAR TEMPORIZADOR

function updateStudyTimer() {
    const elapsed = getStudyElapsed();

    studyTimer.textContent = formatStudyTime(elapsed);

    if (studyState && studyState.running) {
        studyStatus.textContent = "Sessão em curso: " + studyState.subject;
    } else if (studyState) {
        studyStatus.textContent = "Sessão pausada.";
    } else {
        studyStatus.textContent = "Pronto para começar.";
    }

    studyStart.disabled = Boolean(studyState && studyState.running);
    studyPause.disabled = !studyState || !studyState.running;
    studyFinish.disabled = !studyState;
}

// COMEÇAR OU RETOMAR

studyStart.addEventListener("click", function() {
    if (!studyState) {
        const subject = studySubject.value.trim();

        if (!subject) {
            alert("Indica a disciplina que vais estudar.");
            return;
        }

        studyState = {
            subject: subject,
            elapsedSeconds: 0,
            startedAt: Date.now(),
            running: true
        };
    } else {
        studyState.startedAt = Date.now();
        studyState.running = true;
    }

    saveStudyState();

    clearInterval(studyInterval);
    studyInterval = setInterval(updateStudyTimer, 1000);

    updateStudyTimer();
});

// PAUSAR

studyPause.addEventListener("click", function() {
    if (!studyState || !studyState.running) return;

    studyState.elapsedSeconds = getStudyElapsed();
    studyState.startedAt = null;
    studyState.running = false;

    saveStudyState();

    clearInterval(studyInterval);

    updateStudyTimer();
});

// TERMINAR E GUARDAR SESSÃO

studyFinish.addEventListener("click", async function() {
    if (!studyState) return;

    const elapsed = getStudyElapsed();

    if (elapsed < 60) {
        alert("Estuda pelo menos um minuto para registar a sessão.");
        return;
    }

    const { data: newSession, error } = await supabaseClient
        .from("study_sessions")
        .insert({
            subject: studyState.subject,
            duration: elapsed,
            date: new Date().toISOString()
        })
        .select("id, subject, duration, date")
        .single();

    if (error) {
        console.error("Erro ao guardar sessão:", error);
        alert("Não foi possível guardar a sessão de estudo.");
        return;
}

studySessions.push(newSession);

    localStorage.setItem(
        "mikes-study-sessions",
        JSON.stringify(studySessions)
    );

    studyState = null;
    localStorage.removeItem("mikes-study-state");

    clearInterval(studyInterval);

    studySubject.value = "";
    studyTimer.textContent = "00:00:00";

    updateStudyTimer();
    updateStudyHistory();
    updateDashboard();
});

// ATUALIZAR HISTÓRICO E ESTATÍSTICAS

function updateStudyHistory() {
    studyHistory.innerHTML = "";

    const totalSeconds = studySessions.reduce(
        (total, session) => total + session.duration,
        0
    );

    const totalHours = (totalSeconds / 3600).toFixed(1);

    document.getElementById("study-total-hours").textContent =
        totalHours + " h";

    document.getElementById("study-session-count").textContent =
        studySessions.length;

    const dashboardHours = document.getElementById("dashboard-study-hours");

    if (dashboardHours) {
        dashboardHours.textContent = totalHours + " h";
    }

    if (studySessions.length === 0) {
        studyHistory.innerHTML = "<p>Ainda não existem sessões registadas.</p>";
        return;
    }

    [...studySessions].reverse().forEach(session => {
        const item = document.createElement("div");
        item.className = "grade-item";

        const information = document.createElement("div");
        information.className = "study-session-information";

        const subject = document.createElement("strong");
        subject.textContent = session.subject;

        const duration = document.createElement("small");
        duration.textContent =
            "Duração: " + formatStudyTime(session.duration);

        const date = document.createElement("small");
        date.textContent =
            new Date(session.date).toLocaleString("pt-PT");

        information.append(subject, duration, date);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Apagar";
        deleteButton.className = "delete-task";

        deleteButton.addEventListener("click", async function() {

            if (confirm("Queres apagar esta sessão do histórico?")) {

                const { error } = await supabaseClient
                    .from("study_sessions")
                    .delete()
                    .eq("id", session.id);

                if (error) {
                    console.error("Erro ao eliminar sessão:", error);
                    alert("Não foi possível eliminar a sessão.");
                    return;
                }

                studySessions = studySessions.filter(
                    savedSession => savedSession.id !== session.id
                );

                updateStudyHistory();
                updateDashboard();
            }
        });

        item.append(information, deleteButton);
        studyHistory.appendChild(item);
    });
}


// =================================
// SISTEMA DE CÓPIAS DE SEGURANÇA
// =================================

const exportBackupButton = document.getElementById("export-backup");
const importBackupButton = document.getElementById("import-backup-trigger");
const importBackupFile = document.getElementById("import-backup-file");
const backupStatus = document.getElementById("backup-status");


// EXPORTAR DADOS

exportBackupButton.addEventListener("click", function () {

    const backup = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),

        data: {
            grades: grades,
            events: events,
            tasks: tasks,
            goals: goals,
            lessons: lessons,
            studySessions: studySessions,
            studyState: studyState
        }
    };

    const file = new Blob(
        [JSON.stringify(backup, null, 4)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;
    link.download = `mikes-student-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;

    link.click();

    URL.revokeObjectURL(url);

    backupStatus.textContent = "Cópia de segurança exportada com sucesso!";
});


// ABRIR SELETOR DE FICHEIROS

importBackupButton.addEventListener("click", function () {
    importBackupFile.click();
});


// IMPORTAR DADOS

importBackupFile.addEventListener("change", async function () {

    const file = importBackupFile.files[0];

    if (!file) return;

    try {

        const fileContent = await file.text();
        const backup = JSON.parse(fileContent);

        if (
            backup.schemaVersion !== 1 ||
            !backup.data ||
            !Array.isArray(backup.data.grades) ||
            !Array.isArray(backup.data.events) ||
            !Array.isArray(backup.data.tasks) ||
            !Array.isArray(backup.data.goals) ||
            !Array.isArray(backup.data.lessons) ||
            !Array.isArray(backup.data.studySessions) ||
            !(backup.data.studyState === null ||
              (typeof backup.data.studyState === "object" &&
               !Array.isArray(backup.data.studyState)))
        ) {
            throw new Error("Formato de cópia inválido.");
        }

        const confirmation = confirm(
            "ATENÇÃO!\n\n" +
            "Esta operação vai substituir todos os dados atuais pelos dados da cópia de segurança.\n\n" +
            "Queres continuar?"
        );

        if (!confirmation) {
            backupStatus.textContent = "Importação cancelada.";
            importBackupFile.value = "";
            return;
        }

        
        // PARAR TEMPORIZADOR ATUAL

        clearInterval(studyInterval);

        // ENVIAR BACKUP PARA O SUPABASE

        const { error: importError } = await supabaseClient.rpc(
            "import_student_backup",
            {
                p_data: backup.data
            }
        );

        if (importError) {
            throw importError;
        }

        // VOLTAR A CARREGAR OS DADOS DA NUVEM

        const [
            gradesResult,
            eventsResult,
            tasksResult,
            goalsResult,
            lessonsResult,
            sessionsResult
        ] = await Promise.all([
            supabaseClient.from("grades").select("id, name, grade, weight, period, school_year"),
            supabaseClient.from("events").select("id, name, date, type"),
            supabaseClient.from("tasks").select("id, name, date, priority, completed"),
            supabaseClient.from("goals").select("id, name, category, date, completed"),
            supabaseClient.from("lessons").select("id, subject, day, start, end, room"),
            supabaseClient.from("study_sessions").select("id, subject, duration, date")
        ]);

        const results = [
            gradesResult,
            eventsResult,
            tasksResult,
            goalsResult,
            lessonsResult,
            sessionsResult
        ];

        const failedRequest = results.find(result => result.error);

        if (failedRequest) {
            throw failedRequest.error;
        }

        // ATUALIZAR DADOS NA APLICAÇÃO

        grades = gradesResult.data || [];
        events = eventsResult.data || [];
        tasks = tasksResult.data || [];
        goals = goalsResult.data || [];
        lessons = lessonsResult.data || [];
        studySessions = sessionsResult.data || [];

        studyState = backup.data.studyState;

        // LIMPAR DADOS LOCAIS ANTIGOS

        localStorage.removeItem("mikes-grades");
        localStorage.removeItem("mikes-events");
        localStorage.removeItem("mikes-tasks");
        localStorage.removeItem("mikes-goals");
        localStorage.removeItem("mikes-schedule");
        localStorage.removeItem("mikes-study-sessions");

        if (studyState) {
            localStorage.setItem("mikes-study-state", JSON.stringify(studyState));
        } else {
            localStorage.removeItem("mikes-study-state");
        }


        // GUARDAR NO LOCALSTORAGE

        localStorage.setItem("mikes-grades", JSON.stringify(grades));
        localStorage.setItem("mikes-events", JSON.stringify(events));
        localStorage.setItem("mikes-tasks", JSON.stringify(tasks));
        localStorage.setItem("mikes-goals", JSON.stringify(goals));
        localStorage.setItem("mikes-schedule", JSON.stringify(lessons));
        localStorage.setItem("mikes-study-sessions", JSON.stringify(studySessions));

        if (studyState) {
            localStorage.setItem("mikes-study-state", JSON.stringify(studyState));
        } else {
            localStorage.removeItem("mikes-study-state");
        }

        // ATUALIZAR TODA A APLICAÇÃO

        updateGrades();
        updateEvents();
        updateTasks();
        updateGoals();
        updateSchedule();
        updateStudyHistory();
        updateStudyTimer();
        updateDashboard();

        // REINICIAR TEMPORIZADOR SE ESTAVA ATIVO

        if (studyState && studyState.running) {
            studyInterval = setInterval(updateStudyTimer, 1000);
        }

        backupStatus.textContent = "Cópia de segurança importada com sucesso!";

    } catch (error) {

        backupStatus.textContent = "Erro ao importar a cópia de segurança. Consulta a consola.";

        console.error("Erro ao importar cópia:", error);

    }

    importBackupFile.value = "";

});

// INICIALIZAR APLICAÇÃO

updateGrades();
updateEvents();
updateTasks();
updateGoals();
updateSchedule();
updateStudyHistory();
updateStudyTimer();
updateDashboard();


// SINCRONIZAR CLASSIFICAÇÕES COM O SUPABASE

async function loadGradesFromSupabase() {
    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError) throw userError;
    if (!user) return;

    const { data: cloudGrades, error } = await supabaseClient
        .from("grades")
        .select("id, name, grade, weight, period, school_year")
        .order("id", { ascending: true });

    if (error) throw error;

    // IMPORTAR CLASSIFICAÇÕES LOCAIS SE A CONTA ESTIVER VAZIA
    if (cloudGrades.length === 0 && grades.length > 0) {
        const importLocal = confirm(
            `Encontrámos ${grades.length} classificações guardadas neste navegador. Queres importá-las para esta conta?`
        );

        if (importLocal) {
            const localGrades = grades.map(({ name, grade, weight, period, school_year }) => ({
                name,
                grade,
                weight,
                period,
                school_year: school_year ?? null
            }));

            const { data: importedGrades, error: importError } =
                await supabaseClient
                    .from("grades")
                    .insert(localGrades)
                    .select("id, name, grade, weight, period, school_year");

            if (importError) throw importError;

            grades = importedGrades || [];
        } else {
            grades = [];
        }
    } else {
        grades = cloudGrades || [];
    }

    localStorage.removeItem("mikes-grades");


    updateGrades();
    updateDashboard();
}

// DETETAR ENTRADA E SAÍDA DE SESSÃO

let gradeSyncUserId = null;

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        gradeSyncUserId = null;

        // LIMPAR DADOS LOCAIS DA CONTA ANTERIOR

        localStorage.removeItem("mikes-grades");
        localStorage.removeItem("mikes-events");
        localStorage.removeItem("mikes-tasks");
        localStorage.removeItem("mikes-goals");
        localStorage.removeItem("mikes-schedule");
        localStorage.removeItem("mikes-study-sessions");
        localStorage.removeItem("mikes-study-state");

        // LIMPAR ESTADO DO TEMPORIZADOR

        clearInterval(studyInterval);
        studyState = null;

        

        updateStudyTimer();

        grades = [];
        events = [];
        tasks = [];
        goals = [];
        lessons = [];
        studySessions = [];

        updateGrades();
        updateEvents();
        updateTasks();
        updateGoals();
        updateSchedule();
        updateDashboard();
        updateStudyHistory();

        return;
    }

    if (
        session &&
        (event === "INITIAL_SESSION" || event === "SIGNED_IN")
    ) {

        setTimeout(async () => {

            if (gradeSyncUserId === session.user.id) return;

            try {

                await Promise.all([
                    loadGradesFromSupabase(),
                    loadEventsFromSupabase(),
                    loadTasksFromSupabase(),
                    loadGoalsFromSupabase(),
                    loadScheduleFromSupabase(),
                    loadStudySessionsFromSupabase()
                ]);

                gradeSyncUserId = session.user.id;

                console.log("Dados sincronizados com o Supabase!");

            } catch (error) {

                console.error("Erro ao sincronizar dados:", error);

                alert("Não foi possível carregar todos os dados da nuvem.");

            }

        }, 0);

    }

});


if (studyState && studyState.running) {
    studyInterval = setInterval(updateStudyTimer, 1000);
}




/* =====================================
   ORDO — QUICK ADD
===================================== */

// ELEMENTOS
const quickAddButton = document.getElementById("quick-add-button");
const quickAddMenu = document.getElementById("quick-add-menu");
const quickAddOverlay = document.getElementById("quick-add-overlay");
const quickAddClose = document.getElementById("quick-add-close");
const quickAddCancel = document.getElementById("quick-add-cancel");
const quickAddForm = document.getElementById("quick-add-form");
const quickAddTitle = document.getElementById("quick-add-title");
const quickAddFields = document.getElementById("quick-add-fields");

// ABRIR E FECHAR O MENU
function toggleQuickAddMenu() {
    if (!quickAddMenu || !quickAddButton) return;

    const isOpen = !quickAddMenu.hidden;

    quickAddMenu.hidden = isOpen;
    quickAddButton.classList.toggle("is-open", !isOpen);
    quickAddButton.setAttribute("aria-expanded", String(!isOpen));
}

function closeQuickAddMenu() {
    if (!quickAddMenu || !quickAddButton) return;

    quickAddMenu.hidden = true;
    quickAddButton.classList.remove("is-open");
    quickAddButton.setAttribute("aria-expanded", "false");
}

// APENAS UM EVENTO PARA ABRIR O MENU
quickAddButton?.addEventListener("click", function(event) {
    event.preventDefault();
    event.stopPropagation();
    toggleQuickAddMenu();
});

// FECHAR A JANELA
function closeQuickAddModal() {
    if (!quickAddOverlay || !quickAddForm || !quickAddFields) return;

    quickAddOverlay.hidden = true;
    quickAddForm.reset();
    quickAddFields.innerHTML = "";
}

quickAddClose?.addEventListener("click", closeQuickAddModal);
quickAddCancel?.addEventListener("click", closeQuickAddModal);

quickAddOverlay?.addEventListener("click", function(event) {
    if (event.target === quickAddOverlay) {
        closeQuickAddModal();
    }
});

// FECHAR COM ESCAPE
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeQuickAddMenu();
        closeQuickAddModal();
    }
});





// DATA DE HOJE

function getQuickAddToday() {

    const today = new Date();

    return today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

}


// ABRIR FORMULÁRIOS

function openQuickAddForm(type) {

    const forms = {

        grade: {
            title: "Nova classificação",
            html: `
                <label>
                    Disciplina
                    <input type="text" id="quick-grade-subject" required>
                </label>

                <label>
                    Classificação (0–20)
                    <input type="number" id="quick-grade-value"
                        min="0" max="20" step="0.1" required>
                </label>

                <label>
                    Peso (%)
                    <input type="number" id="quick-grade-weight"
                        min="1" max="100" value="100" required>
                </label>

                <label>
                    Período
                    <select id="quick-grade-period">
                        <option value="1.ª Intercalar — 1.º Semestre">1.ª Intercalar — 1.º Semestre</option>
                        <option value="2.ª Intercalar — 1.º Semestre">2.ª Intercalar — 1.º Semestre</option>
                        <option value="1.ª Intercalar — 2.º Semestre">1.ª Intercalar — 2.º Semestre</option>
                        <option value="2.ª Intercalar — 2.º Semestre">2.ª Intercalar — 2.º Semestre</option>
                    </select>
                </label>
            `
        },

        event: {
            title: "Novo evento",
            html: `
                <label>
                    Nome do evento
                    <input type="text" id="quick-event-name" required>
                </label>

                <label>
                    Data
                    <input type="date" id="quick-event-date"
                        min="${getQuickAddToday()}" required>
                </label>

                <label>
                    Tipo de evento
                    <select id="quick-event-type">
                        <option value="Teste">Teste</option>
                        <option value="Trabalho">Trabalho</option>
                        <option value="Apresentação">Apresentação</option>
                        <option value="Outro">Outro</option>
                    </select>
                </label>
            `
        },

        task: {
            title: "Nova tarefa",
            html: `
                <label>
                    Nome da tarefa
                    <input type="text" id="quick-task-name" required>
                </label>

                <label>
                    Data limite
                    <input type="date" id="quick-task-date"
                        min="${getQuickAddToday()}">
                </label>

                <label>
                    Prioridade
                    <select id="quick-task-priority">
                        <option value="Baixa">Baixa</option>
                        <option value="Média" selected>Média</option>
                        <option value="Alta">Alta</option>
                    </select>
                </label>
            `
        },

        goal: {
            title: "Novo objetivo",
            html: `
                <label>
                    Nome do objetivo
                    <input type="text" id="quick-goal-name" required>
                </label>

                <label>
                    Categoria
                    <select id="quick-goal-category">
                        <option value="Académico">Académico</option>
                        <option value="Estudo">Estudo</option>
                        <option value="Pessoal">Pessoal</option>
                    </select>
                </label>

                <label>
                    Data limite
                    <input type="date" id="quick-goal-date"
                        min="${getQuickAddToday()}">
                </label>
            `
        }

    };

    const selectedForm = forms[type];

    if (!selectedForm) return;

    quickAddTitle.textContent = selectedForm.title;
    quickAddFields.innerHTML = selectedForm.html;

    closeQuickAddMenu();

    quickAddOverlay.hidden = false;

    const firstInput = quickAddFields.querySelector("input");

    if (firstInput) {
        firstInput.focus();
    }

}


// ESCOLHER UMA OPÇÃO

quickAddMenu.querySelectorAll("[data-quick-add]").forEach(button => {

    button.addEventListener("click", function() {

        const type = this.dataset.quickAdd;

        // O estudo utiliza o temporizador já existente
        if (type === "study") {

            closeQuickAddMenu();

            if (typeof navigateToSection === "function") {
                navigateToSection("estudo");
            } else {
                document.querySelector('.ordo-nav-link[href="#estudo"]')?.click();
            }

            document.getElementById("study-subject")?.focus();

            return;
        }

        // ABRIR O ORDO AI
        if (type === "ai") {
            closeQuickAddMenu();

            if (typeof navigateToSection === "function") {
                navigateToSection("ordo-ai");
            }

            return;
        }

        openQuickAddForm(type);

    });

});


// GUARDAR E REUTILIZAR OS FORMULÁRIOS EXISTENTES

quickAddForm.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!quickAddForm.reportValidity()) return;

    const title = quickAddTitle.textContent;

    if (title === "Nova classificação") {

        document.getElementById("subject-name").value =
            document.getElementById("quick-grade-subject").value;

        document.getElementById("subject-grade").value =
            document.getElementById("quick-grade-value").value;

        document.getElementById("subject-weight").value =
            document.getElementById("quick-grade-weight").value;

        document.getElementById("subject-period").value =
            document.getElementById("quick-grade-period").value;

        document.getElementById("add-grade").click();

    }

    else if (title === "Novo evento") {

        document.getElementById("event-name").value =
            document.getElementById("quick-event-name").value;

        document.getElementById("event-date").value =
            document.getElementById("quick-event-date").value;

        document.getElementById("event-type").value =
            document.getElementById("quick-event-type").value;

        document.getElementById("add-event").click();

    }

    else if (title === "Nova tarefa") {

        document.getElementById("task-name").value =
            document.getElementById("quick-task-name").value;

        document.getElementById("task-date").value =
            document.getElementById("quick-task-date").value;

        document.getElementById("task-priority").value =
            document.getElementById("quick-task-priority").value;

        document.getElementById("add-task").click();

    }

    else if (title === "Novo objetivo") {

        document.getElementById("goal-name").value =
            document.getElementById("quick-goal-name").value;

        document.getElementById("goal-category").value =
            document.getElementById("quick-goal-category").value;

        document.getElementById("goal-date").value =
            document.getElementById("quick-goal-date").value;

        document.getElementById("add-goal").click();

    }

    closeQuickAddModal();

});

// =====================================
// ORDO — OBJETIVO ACADÉMICO
// =====================================

const academicTargetButton =
    document.getElementById("edit-academic-target");

const academicTargetEditor =
    document.getElementById("academic-target-editor");

const academicTargetInput =
    document.getElementById("academic-target-input");

const saveAcademicTargetButton =
    document.getElementById("save-academic-target");

const cancelAcademicTargetButton =
    document.getElementById("cancel-academic-target");

const academicTargetMessage =
    document.getElementById("academic-target-message");


// ABRIR EDITOR
academicTargetButton?.addEventListener("click", function() {

    academicTargetEditor.hidden = false;

    academicTargetInput.value =
        window.ordoAcademicTarget ?? "";

    academicTargetMessage.textContent = "";

});


// CANCELAR EDIÇÃO
cancelAcademicTargetButton?.addEventListener("click", function() {

    academicTargetEditor.hidden = true;
    academicTargetMessage.textContent = "";

});


// ATUALIZAR APRESENTAÇÃO DA META
function updateAcademicTargetDisplay(target) {

    const targetValue =
        document.getElementById("academic-target-value");

    const targetDescription =
        document.getElementById("academic-target-description");

    if (!targetValue || !targetDescription) return;

    if (typeof target !== "number") {

        targetValue.textContent = "Ainda sem objetivo definido";

        targetDescription.textContent =
            "Define uma média que pretendes alcançar.";

        return;
    }

    const currentAverage =
        grades.length > 0 ? calculateAverage(grades) : null;

    targetValue.textContent =
        `Meta definida: ${target.toLocaleString("pt-PT")}/20 valores`;

    if (currentAverage === null) {

        targetDescription.textContent =
            "Regista classificações para acompanhares a tua evolução.";

        return;
    }

    const difference = target - currentAverage;

    if (difference <= 0) {

        targetDescription.textContent =
            `A tua média atual é ${currentAverage.toFixed(1).replace(".", ",")}. Já atingiste o teu objetivo!`;

    } else {

        targetDescription.textContent =
            `Média atual: ${currentAverage.toFixed(1).replace(".", ",")}. Faltam ${difference.toFixed(1).replace(".", ",")} valores para atingir a meta.`;

    }

}


// GUARDAR OBJETIVO
saveAcademicTargetButton?.addEventListener("click", async function() {

    const target = Number(academicTargetInput.value);

    if (
        academicTargetInput.value.trim() === "" ||
        !Number.isFinite(target) ||
        target < 0 ||
        target > 20
    ) {

        academicTargetMessage.textContent =
            "Introduz uma média válida entre 0 e 20.";

        return;
    }

    saveAcademicTargetButton.disabled = true;
    academicTargetMessage.textContent = "A guardar...";

    try {

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!user) {
            throw new Error("Não existe uma sessão ativa.");
        }

        const { data: profileData, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("preferences")
                .eq("user_id", user.id)
                .single();

        if (profileError) throw profileError;

        const updatedPreferences = {
            ...(profileData.preferences || {}),
            academicTarget: target
        };

        const { error: updateError } =
            await supabaseClient
                .from("profiles")
                .update({
                    preferences: updatedPreferences
                })
                .eq("user_id", user.id);

        if (updateError) throw updateError;

        window.ordoAcademicTarget = target;

        updateAcademicTargetDisplay(target);

        academicTargetMessage.textContent =
            "Objetivo guardado com sucesso!";

        academicTargetEditor.hidden = true;

    } catch (error) {

        console.error("Erro ao guardar objetivo académico:", error);

        academicTargetMessage.textContent =
            "Não foi possível guardar o objetivo. Tenta novamente.";

    } finally {

        saveAcademicTargetButton.disabled = false;

    }

});


// =====================================
// ORDO — NAVEGAÇÃO DO HISTÓRICO
// =====================================

const academicYearCards = document.querySelectorAll(
    ".academic-year-card[data-school-year]"
);

const academicShowAllButton =
    document.getElementById("academic-show-all");


// SELECIONAR UM ANO
academicYearCards.forEach(function(card) {

    const year = card.dataset.schoolYear;

    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute(
        "aria-label",
        `Consultar avaliações do ${year}.º ano`
    );

    function selectAcademicYear() {

        schoolYearFilter.value = year;

        academicYearCards.forEach(function(otherCard) {
            otherCard.classList.toggle(
                "selected",
                otherCard === card
            );
        });

        updateGrades();

        document.getElementById("grade-list")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    card.addEventListener("click", selectAcademicYear);

    card.addEventListener("keydown", function(event) {

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            selectAcademicYear();
        }

    });

});


// MOSTRAR TODOS OS ANOS
academicShowAllButton?.addEventListener("click", function() {

    schoolYearFilter.value = "Todos";

    academicYearCards.forEach(function(card) {
        card.classList.remove("selected");
    });

    updateGrades();

    document.getElementById("grade-list")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// SINCRONIZAR OS CARTÕES COM O FILTRO
schoolYearFilter?.addEventListener("change", function() {

    academicYearCards.forEach(function(card) {

        card.classList.toggle(
            "selected",
            card.dataset.schoolYear === schoolYearFilter.value
        );

    });

});



// =====================================
// ORDO — CLASSIFICAÇÕES FINAIS DO CURSO
// =====================================

const courseFinalSubject = document.getElementById("course-final-subject");
const courseFinalYear = document.getElementById("course-final-year");
const courseFinalDuration = document.getElementById("course-final-duration");

const courseGrade10 = document.getElementById("course-grade-10");
const courseGrade11 = document.getElementById("course-grade-11");
const courseGrade12 = document.getElementById("course-grade-12");

const courseHasExam = document.getElementById("course-has-exam");
const courseExamGrade = document.getElementById("course-exam-grade");
const courseExamContainer = document.getElementById("course-exam-container");

const addCourseFinalGradeButton = document.getElementById("add-course-final-grade");
const courseFinalGradeList = document.getElementById("course-final-grade-list");
const courseFinalAverage = document.getElementById("course-final-average");
const courseFinalDescription = document.getElementById("course-final-description");
const courseFinalMessage = document.getElementById("course-final-message");


const courseFinalForm = document.querySelector(".course-final-form");

let courseFinalGrades = [];
let editingCourseFinalGradeId = null;


// =====================================
// CAMPOS DINÂMICOS
// =====================================

function updateCourseGradeFields() {

    const duration = courseFinalDuration.value;

    let completionYear = Number(courseFinalYear.value);

    // Uma disciplina trienal termina no 12.º ano.
    if (duration === "trienal") {
        completionYear = 12;
        courseFinalYear.value = "12";
    }

    // Uma disciplina bienal não pode terminar no 10.º ano.
    if (duration === "bienal" && completionYear < 11) {
        completionYear = 11;
        courseFinalYear.value = "11";
    }

    const requiredYears = [];

    if (duration === "trienal") {
        requiredYears.push(10, 11, 12);
    }

    if (duration === "bienal") {
        requiredYears.push(completionYear - 1, completionYear);
    }

    if (duration === "anual") {
        requiredYears.push(completionYear);
    }

    const containers = {
        10: document.getElementById("course-grade-10-container"),
        11: document.getElementById("course-grade-11-container"),
        12: document.getElementById("course-grade-12-container")
    };

    Object.entries(containers).forEach(([year, container]) => {

        if (!container) return;

        container.hidden = !requiredYears.includes(Number(year));

    });

    // Atualizar opções do ano de conclusão.
    Array.from(courseFinalYear.options).forEach(option => {

        const year = Number(option.value);

        option.disabled =
            duration === "trienal"
                ? year !== 12
                : duration === "bienal"
                    ? year === 10
                    : false;

    });

}


// =====================================
// CÁLCULO DA CIF E CFD
// =====================================

function calculateFinalClassification(annualGrades, duration, hasExam, examGrade) {

    let requiredYears = [];

    const completionYear = Number(courseFinalYear.value);

    if (duration === "trienal") {
        requiredYears = [10, 11, 12];
    }

    if (duration === "bienal") {
        requiredYears = [completionYear - 1, completionYear];
    }

    if (duration === "anual") {
        requiredYears = [completionYear];
    }

    const values = requiredYears.map(year => annualGrades[year]);

    if (values.some(value => value === undefined || value === null || value === "")) {
        throw new Error("Preenche todas as classificações anuais necessárias.");
    }

    let cif;

    if (duration === "anual") {
        cif = Number(values[0]);
    } else {
        const cifAverage =
            values.reduce((total, value) => total + Number(value), 0) / values.length;

        cif = Math.round(cifAverage);
    }

    let cfd = cif;

    if (hasExam) {

        if (examGrade === null || examGrade === "") {
            throw new Error("Introduz a classificação do exame nacional.");
        }

        // Fórmula oficial da classificação final da disciplina.
        cfd = Math.round(
            (7.5 * cif + 2.5 * Number(examGrade)) / 10
        );

    }

    return {
        cif,
        cfd,
        requiredYears
    };

}

function updateCourseFinalPreview() {

    const cifDisplay = document.getElementById("course-preview-cif");
    const cfdDisplay = document.getElementById("course-preview-cfd");
    const detailDisplay = document.getElementById("course-preview-detail");

    if (!cifDisplay || !cfdDisplay || !detailDisplay) return;

    const duration = courseFinalDuration.value;
    const completionYear = Number(courseFinalYear.value);

    let requiredYears = [];

    if (duration === "trienal") {
        requiredYears = [10, 11, 12];
    } else if (duration === "bienal") {
        requiredYears = [completionYear - 1, completionYear];
    } else {
        requiredYears = [completionYear];
    }

    const gradeInputs = {
        10: courseGrade10,
        11: courseGrade11,
        12: courseGrade12
    };

    const values = [];

    for (const year of requiredYears) {

        const rawValue = gradeInputs[year].value;

        if (rawValue === "") {
            cifDisplay.textContent = "--";
            cfdDisplay.textContent = "--";
            detailDisplay.textContent =
                `Falta preencher a classificação do ${year}.º ano.`;
            return;
        }

        const value = Number(rawValue);

        if (!Number.isInteger(value) || value < 0 || value > 20) {
            cifDisplay.textContent = "--";
            cfdDisplay.textContent = "--";
            detailDisplay.textContent =
                "As classificações anuais devem ser valores inteiros entre 0 e 20.";
            return;
        }

        values.push(value);
    }

    let cif;

    if (duration === "anual") {
        cif = values[0];
    } else {
        cif = Math.round(
            values.reduce((total, value) => total + value, 0) / values.length
        );
    }

    cifDisplay.textContent = `${cif}/20`;

    if (courseHasExam.checked) {

        const rawExamGrade = courseExamGrade.value;

        if (rawExamGrade === "") {
            cfdDisplay.textContent = "--";
            detailDisplay.textContent =
                "CIF calculada. Falta introduzir a classificação do exame.";
            return;
        }

        const examGrade = Number(rawExamGrade);

        if (!Number.isFinite(examGrade) || examGrade < 0 || examGrade > 20) {
            cfdDisplay.textContent = "--";
            detailDisplay.textContent =
                "A classificação do exame deve estar entre 0 e 20.";
            return;
        }

        const cfd = Math.round(
            (7.5 * cif + 2.5 * examGrade) / 10
        );

        cfdDisplay.textContent = `${cfd}/20`;

        detailDisplay.textContent =
            `CFD = 75% da CIF (${cif}) + 25% do exame (${examGrade}). Resultado arredondado às unidades.`;

    } else {

        cfdDisplay.textContent = `${cif}/20`;

        detailDisplay.textContent =
            duration === "anual"
                ? "Disciplina anual: a CFD corresponde à classificação anual."
                : "A CFD corresponde à média das classificações anuais, arredondada às unidades.";
    }
}

// =====================================
// CARREGAR CLASSIFICAÇÕES DO SUPABASE
// =====================================

async function loadCourseFinalGrades() {

    const { data, error } = await supabaseClient
        .from("course_final_grades")
        .select("*")
        .order("subject");

    if (error) {

        console.error("Erro ao carregar classificações finais:", error);

        courseFinalGradeList.textContent =
            "Não foi possível carregar as classificações finais.";

        return;

    }

    courseFinalGrades = data || [];

    updateCourseFinalGrades();

}


// =====================================
// CALCULAR A CFC
// =====================================

function calculateCourseFinalAverage() {

    const includedGrades = courseFinalGrades.filter(item => {

        const normalizedName = item.subject
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

        return (
            normalizedName !== "educacao moral e religiosa" &&
            normalizedName !== "emr" &&
            item.final_grade !== null &&
            item.final_grade !== undefined
        );

    });

    if (includedGrades.length === 0) {
        return null;
    }

    const weights = {
        trienal: 3,
        bienal: 2,
        anual: 1
    };

    let weightedTotal = 0;
    let totalWeight = 0;

    includedGrades.forEach(item => {

        const weight = weights[item.subject_duration];

        if (!weight) return;

        weightedTotal += Number(item.final_grade) * weight;
        totalWeight += weight;

    });

    if (totalWeight === 0) {
        return null;
    }

    return weightedTotal / totalWeight;

}


function updateCourseFinalBreakdown() {

    const container = document.getElementById("course-final-breakdown-list");
    const description = document.getElementById("course-final-breakdown-description");

    if (!container || !description) return;

    container.innerHTML = "";

    const validGrades = courseFinalGrades.filter(subject => {

        const normalizedName = subject.subject
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

        return normalizedName !== "emr" &&
            normalizedName !== "educacao moral e religiosa" &&
            subject.final_grade !== null &&
            subject.final_grade !== undefined &&
            subject.final_grade !== "";

    });

    if (validGrades.length === 0) {
        container.textContent =
            "Ainda não existem classificações finais para analisar.";

        description.textContent = "";
        return;
    }

    const weights = {
        trienal: 3,
        bienal: 2,
        anual: 1
    };

    let totalWeightedPoints = 0;
    let totalWeights = 0;

    validGrades.forEach(subject => {

        const weight = weights[subject.subject_duration];

        if (!weight) return;

        totalWeightedPoints += Number(subject.final_grade) * weight;
        totalWeights += weight;

        const row = document.createElement("div");
        row.className = "course-breakdown-row";

        const information = document.createElement("div");
        information.className = "course-breakdown-information";

        const name = document.createElement("strong");
        name.textContent = subject.subject;

        const details = document.createElement("small");
        details.textContent =
            `${subject.subject_duration.charAt(0).toUpperCase() + subject.subject_duration.slice(1)} · ${subject.final_grade}/20`;

        information.appendChild(name);
        information.appendChild(details);

        const weightLabel = document.createElement("span");
        weightLabel.className = "course-breakdown-weight";
        weightLabel.textContent = `Peso ${weight}`;

        const contribution = document.createElement("strong");
        contribution.className = "course-breakdown-contribution";
        contribution.textContent =
            `${(Number(subject.final_grade) * weight).toLocaleString("pt-PT")} pontos`;

        row.appendChild(information);
        row.appendChild(weightLabel);
        row.appendChild(contribution);

        container.appendChild(row);

    });

    description.textContent =
        `Cálculo: ${totalWeightedPoints.toLocaleString("pt-PT")} pontos ponderados ÷ ${totalWeights} pesos. São consideradas ${validGrades.length} disciplinas registadas, excluindo Educação Moral e Religiosa.`;
}

// =====================================
// APRESENTAR CLASSIFICAÇÕES
// =====================================

function updateCourseFinalGrades() {

    courseFinalGradeList.innerHTML = "";

    const average = calculateCourseFinalAverage();

    if (average === null) {

        courseFinalAverage.textContent = "--";

        courseFinalDescription.textContent =
            "Regista as classificações finais das disciplinas.";

    } else {

        // Para acesso ao ensino superior, a CFC é apresentada
        // às décimas sem arredondamento.
        const cfcForAccess = Math.floor(
            (average + Number.EPSILON) * 10
        ) / 10;

        const points200 = cfcForAccess * 10;

        courseFinalAverage.textContent =
            `${cfcForAccess.toFixed(1).replace(".", ",")} / 20`;

        courseFinalDescription.textContent =
            `Equivalente a ${points200} pontos na escala de 0–200. Estimativa baseada nas disciplinas registadas.`;

    }

    if (courseFinalGrades.length === 0) {

        courseFinalGradeList.textContent =
            "Ainda não existem classificações finais registadas.";

        return;

    }

    courseFinalGrades.forEach(subject => {

        const item = document.createElement("div");
        item.className = "academic-subject-row";

        const information = document.createElement("div");
        information.className = "academic-subject-information";

        const name = document.createElement("strong");
        name.textContent = subject.subject;

        const details = document.createElement("small");

        const durationLabels = {
            trienal: "Trienal",
            bienal: "Bienal",
            anual: "Anual"
        };

        details.textContent =
            `${durationLabels[subject.subject_duration]} · Conclusão no ${subject.school_year}.º ano`;

        information.appendChild(name);
        information.appendChild(details);

        const grade = document.createElement("strong");
        grade.className = "academic-subject-average";

        grade.textContent =
            subject.final_grade === null
                ? "Por calcular"
                : `${subject.final_grade}/20`;

        const actions = document.createElement("div");
        actions.className = "course-final-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Editar";

        editButton.addEventListener("click", () => {

            editingCourseFinalGradeId = subject.id;

            courseFinalSubject.value = subject.subject;
            courseFinalDuration.value = subject.subject_duration;
            courseFinalYear.value = String(subject.school_year);

            updateCourseGradeFields();

            const annualGrades = subject.annual_grades || {};

            courseGrade10.value = annualGrades["10"] ?? "";
            courseGrade11.value = annualGrades["11"] ?? "";
            courseGrade12.value = annualGrades["12"] ?? "";

            courseHasExam.checked = Boolean(subject.has_national_exam);

            courseExamGrade.value = subject.exam_grade ?? "";

            courseExamContainer.hidden = !courseHasExam.checked;

            addCourseFinalGradeButton.textContent =
                "Guardar alterações";


            cancelCourseFinalEditButton.hidden = false;


            courseFinalMessage.textContent =
                "Estás a editar esta disciplina.";

            courseFinalSubject.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Eliminar";

        deleteButton.addEventListener("click", async () => {

            if (!confirm(`Queres eliminar ${subject.subject}?`)) {
                return;
            }

            const { error } = await supabaseClient
                .from("course_final_grades")
                .delete()
                .eq("id", subject.id);

            if (error) {

                console.error(error);
                alert("Não foi possível eliminar a disciplina.");

                return;

            }

            courseFinalGrades = courseFinalGrades.filter(
                item => item.id !== subject.id
            );

            updateCourseFinalGrades();

        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        item.appendChild(information);
        item.appendChild(grade);
        item.appendChild(actions);

        courseFinalGradeList.appendChild(item);

    });

    updateCourseFinalBreakdown();
}


// =====================================
// REINICIAR FORMULÁRIO
// =====================================

function resetCourseFinalForm() {

    editingCourseFinalGradeId = null;

    courseFinalSubject.value = "";

    courseFinalDuration.value = "trienal";
    courseFinalYear.value = "12";

    courseGrade10.value = "";
    courseGrade11.value = "";
    courseGrade12.value = "";

    courseHasExam.checked = false;
    courseExamGrade.value = "";

    courseExamContainer.hidden = true;

    addCourseFinalGradeButton.textContent =
        "Calcular e guardar classificação";

    courseFinalMessage.textContent = "";

    updateCourseGradeFields();

}


// =====================================
// EVENTOS DOS CAMPOS
// =====================================

courseFinalDuration.addEventListener("change", function() {
    updateCourseGradeFields();
    updateCourseFinalPreview();
});

[
    courseGrade10,
    courseGrade11,
    courseGrade12,
    courseExamGrade
].forEach(input => {
    input.addEventListener("input", updateCourseFinalPreview);
});

courseHasExam.addEventListener("change", function() {
    courseExamContainer.hidden = !courseHasExam.checked;
    updateCourseFinalPreview();
});

const cancelCourseFinalEditButton =
    document.getElementById("cancel-course-final-edit");

if (cancelCourseFinalEditButton) {

    cancelCourseFinalEditButton.hidden = true;

    cancelCourseFinalEditButton.addEventListener("click", () => {
        resetCourseFinalForm();
        updateCourseFinalPreview();
        cancelCourseFinalEditButton.hidden = true;
    });

}


// =====================================
// ADICIONAR OU ATUALIZAR DISCIPLINA
// =====================================

addCourseFinalGradeButton.addEventListener("click", async function() {

    const subject = courseFinalSubject.value.trim();

    const duration = courseFinalDuration.value;

    const year = Number(courseFinalYear.value);

    const hasExam = courseHasExam.checked;

    const examGradeText = courseExamGrade.value.trim();

    const examGrade = hasExam ? Number(examGradeText) : null;

    const annualGrades = {
        10: courseGrade10.value === "" ? null : Number(courseGrade10.value),
        11: courseGrade11.value === "" ? null : Number(courseGrade11.value),
        12: courseGrade12.value === "" ? null : Number(courseGrade12.value)
    };

    if (!subject) {

        alert("Introduz o nome da disciplina.");
        return;

    }

    if (
        duration === "trienal" && year !== 12 ||
        duration === "bienal" && year < 11
    ) {

        alert("O ano de conclusão não corresponde à duração da disciplina.");
        return;

    }

    const requiredYears =
        duration === "trienal"
            ? [10, 11, 12]
            : duration === "bienal"
                ? [year - 1, year]
                : [year];

    for (const requiredYear of requiredYears) {

        const value = annualGrades[requiredYear];

        if (
            value === null ||
            !Number.isInteger(value) ||
            value < 0 ||
            value > 20
        ) {

            alert(`Introduz uma classificação válida para o ${requiredYear}.º ano.`);
            return;

        }

    }

    if (
        hasExam &&
        (
            examGradeText === "" ||
            !Number.isFinite(examGrade) ||
            examGrade < 0 ||
            examGrade > 20
        )
    ) {

        alert("Introduz uma classificação de exame válida entre 0 e 20.");
        return;

    }

    let calculation;

    try {

        calculation = calculateFinalClassification(
            annualGrades,
            duration,
            hasExam,
            examGrade
        );

    } catch (error) {

        alert(error.message);
        return;

    }

    const existingSubject = courseFinalGrades.find(item =>
        item.subject.trim().toLowerCase() === subject.toLowerCase() &&
        item.id !== editingCourseFinalGradeId
    );

    if (existingSubject) {

        alert("Já existe uma disciplina com esse nome.");
        return;

    }

    const payload = {
        subject,
        final_grade: calculation.cfd,
        school_year: year,
        subject_duration: duration,
        annual_grades: annualGrades,
        has_national_exam: hasExam,
        exam_grade: examGrade
    };

    addCourseFinalGradeButton.disabled = true;

    try {

        let savedData;
        let error;

        if (editingCourseFinalGradeId) {

            const result = await supabaseClient
                .from("course_final_grades")
                .update(payload)
                .eq("id", editingCourseFinalGradeId)
                .select()
                .single();

            savedData = result.data;
            error = result.error;

        } else {

            const { data: { user }, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                throw new Error("Tens de iniciar sessão para guardar.");
            }

            const result = await supabaseClient
                .from("course_final_grades")
                .insert({
                    ...payload,
                    user_id: user.id
                })
                .select()
                .single();

            savedData = result.data;
            error = result.error;

        }

        if (error) throw error;

        if (editingCourseFinalGradeId) {

            courseFinalGrades = courseFinalGrades.map(item =>
                item.id === editingCourseFinalGradeId
                    ? savedData
                    : item
            );

        } else {

            courseFinalGrades.push(savedData);

        }

        resetCourseFinalForm();
        updateCourseFinalPreview();

        cancelCourseFinalEditButton.hidden = true;

        courseFinalMessage.textContent =
            `CFD calculada: ${calculation.cfd}/20. CIF: ${calculation.cif}/20.`;

        updateCourseFinalGrades();

    } catch (error) {

        console.error("Erro ao guardar classificação final:", error);

        alert(
            error.code === "23505"
                ? "Já existe uma disciplina com esse nome."
                : "Não foi possível guardar a classificação."
        );

    } finally {

        addCourseFinalGradeButton.disabled = false;

    }

});


// =====================================
// INICIALIZAÇÃO
// =====================================

updateCourseGradeFields();

loadCourseFinalGrades();
