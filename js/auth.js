
console.log("Sistema de autenticação iniciado!");

// ELEMENTOS HTML

const authScreen = document.getElementById("auth-screen");
const authName = document.getElementById("auth-name");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authSubmit = document.getElementById("auth-submit");
const authToggle = document.getElementById("auth-toggle");
const authMessage = document.getElementById("auth-message");

// MODO DE AUTENTICAÇÃO

let isRegistering = false;

// ALTERNAR ENTRE LOGIN E REGISTO

authToggle.addEventListener("click", () => {

    isRegistering = !isRegistering;

    authName.style.display = isRegistering ? "block" : "none";

    authSubmit.textContent = isRegistering
        ? "Criar conta"
        : "Entrar";

    authToggle.textContent = isRegistering
        ? "Já tenho uma conta"
        : "Criar uma conta";

    authPassword.setAttribute(
        "autocomplete",
        isRegistering ? "new-password" : "current-password"
    );

    authMessage.textContent = "";

});

// REGISTAR OU INICIAR SESSÃO

authSubmit.addEventListener("click", async () => {

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    if (!email || !password || (isRegistering && !name)) {
        authMessage.textContent = "Preenche todos os campos.";
        return;
    }

    authSubmit.disabled = true;
    authMessage.textContent = "A processar...";

    try {

        if (isRegistering) {

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        display_name: name
                    }
                }
            });

            if (error) throw error;

            authMessage.textContent =
                "Conta criada! Verifica o teu email para confirmar o registo.";

        } else {

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            authMessage.textContent = "Sessão iniciada!";

        }

    } catch (error) {

        authMessage.textContent = error.message;
        console.error("Erro de autenticação:", error);

    } finally {

        authSubmit.disabled = false;

    }

});

// CONTROLAR A SESSÃO

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (session) {

        document.body.classList.add("authenticated");
        authScreen.style.display = "none";

        // CARREGAR PERFIL DEPOIS DO EVENTO DE AUTENTICAÇÃO

        setTimeout(() => {
            loadProfile(session.user.id);
        }, 0);

        console.log("Aluno autenticado!");

    } else {

        document.body.classList.remove("authenticated");
        authScreen.style.display = "flex";

    }

});

// BOTÃO DE SAIR

// TERMINAR SESSÃO

const logoutButton = document.getElementById("logout-button");

logoutButton.addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        console.error("Erro ao terminar sessão:", error.message);
        return;
    }

    console.log("Sessão terminada!");

});

/* =====================================
   ORDO — SINCRONIZAÇÃO DO PERFIL
===================================== */

function syncSidebarProfile(name, avatarUrl = null) {

    const sidebarName = document.getElementById("sidebar-user-name");

    const sidebarAvatar = document.getElementById("sidebar-avatar");
    const sidebarInitial = document.getElementById("sidebar-avatar-initial");
    const sidebarImage = document.getElementById("sidebar-avatar-image");

    const displayName = name?.trim() || "O teu perfil";
    const initial = displayName.charAt(0).toUpperCase();

    // Atualizar nome
    if (sidebarName) {
        sidebarName.textContent = displayName;
    }

    // Atualizar inicial
    if (sidebarInitial) {
        sidebarInitial.textContent = initial;
    }

    // Atualizar fotografia
    if (sidebarImage && sidebarInitial) {

        if (avatarUrl) {
            sidebarImage.src = avatarUrl;
            sidebarImage.hidden = false;
            sidebarInitial.hidden = true;

        } else {
            sidebarImage.removeAttribute("src");
            sidebarImage.hidden = true;
            sidebarInitial.hidden = false;
        }
    }
}

// =====================================
// ORDO — SISTEMA DE ONBOARDING
// =====================================

let onboardingUserId = null;
let onboardingCurrentStep = -1;

const onboardingSteps = [
    {
        label: "PASSO 1 — DASHBOARD",
        title: "Tudo começa aqui.",
        description: "No Dashboard tens uma visão geral da tua vida académica: próximas avaliações, tarefas pendentes, objetivos e tempo de estudo."
    },
    {
        label: "PASSO 2 — CALENDÁRIO",
        title: "Organiza o teu tempo.",
        description: "No Calendário podes acompanhar testes, trabalhos e outros acontecimentos. Seleciona um dia para consultar a respetiva agenda."
    },
    {
        label: "PASSO 3 — QUICK ADD",
        title: "Regista tudo rapidamente.",
        description: "Utiliza o botão + para adicionar notas, tarefas, eventos, objetivos ou sessões de estudo sem teres de percorrer vários menus."
    }
];


// CRIAR A JANELA DO TUTORIAL
function createOnboardingModal() {

    if (document.getElementById("ordo-onboarding-overlay")) {
        return;
    }

    const overlay = document.createElement("div");

    overlay.id = "ordo-onboarding-overlay";
    overlay.className = "ordo-onboarding-overlay";
    overlay.hidden = true;

    overlay.innerHTML = `
        <section
            class="ordo-onboarding-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ordo-onboarding-title"
        >
            <div class="ordo-onboarding-label" id="ordo-onboarding-label">
                BEM-VINDO AO ORDO
            </div>

            <h2 id="ordo-onboarding-title"></h2>

            <p id="ordo-onboarding-description"></p>

            <div class="ordo-onboarding-progress" id="ordo-onboarding-progress">
                <span></span>
                <span></span>
                <span></span>
            </div>

            <div class="ordo-onboarding-actions" id="ordo-onboarding-actions"></div>
        </section>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener("click", function(event) {

        const button = event.target.closest("[data-onboarding-action]");

        if (!button) return;

        const action = button.dataset.onboardingAction;

        if (action === "start") {
            onboardingCurrentStep = 0;
            renderOnboardingStep();
        }

        if (action === "next") {
            onboardingCurrentStep++;
            renderOnboardingStep();
        }

        if (action === "back") {
            onboardingCurrentStep--;
            renderOnboardingStep();
        }

        if (action === "skip" || action === "finish") {
            finishOnboarding();
        }

    });
}


// MOSTRAR O PASSO ATUAL
function renderOnboardingStep() {

    const overlay = document.getElementById("ordo-onboarding-overlay");

    if (!overlay) return;

    const label = document.getElementById("ordo-onboarding-label");
    const title = document.getElementById("ordo-onboarding-title");
    const description = document.getElementById("ordo-onboarding-description");
    const progress = document.getElementById("ordo-onboarding-progress");
    const actions = document.getElementById("ordo-onboarding-actions");

    overlay.hidden = false;

    // ECRÃ INICIAL
    if (onboardingCurrentStep === -1) {

        label.textContent = "BEM-VINDO AO ORDO";
        title.textContent = "A tua organização começa aqui.";
        description.textContent =
            "O ORDO foi criado para te ajudar a organizar os estudos, acompanhar os teus objetivos e gerir melhor o teu tempo. Vamos conhecer as principais funcionalidades?";

        progress.style.display = "none";

        actions.innerHTML = `
            <button class="ordo-onboarding-skip"
                data-onboarding-action="skip">
                Agora não
            </button>

            <button class="ordo-onboarding-primary"
                data-onboarding-action="start">
                Começar
            </button>
        `;

        return;
    }

    const step = onboardingSteps[onboardingCurrentStep];

    if (!step) return;

    label.textContent = step.label;
    title.textContent = step.title;
    description.textContent = step.description;

    progress.style.display = "flex";

    progress.querySelectorAll("span").forEach((item, index) => {
        item.classList.toggle("active", index <= onboardingCurrentStep);
    });

    const backButton = onboardingCurrentStep > 0
        ? `
            <button class="ordo-onboarding-secondary"
                data-onboarding-action="back">
                Anterior
            </button>
        `
        : "";

    const nextButton = onboardingCurrentStep < onboardingSteps.length - 1
        ? `
            <button class="ordo-onboarding-primary"
                data-onboarding-action="next">
                Continuar
            </button>
        `
        : `
            <button class="ordo-onboarding-primary"
                data-onboarding-action="finish">
                Concluir
            </button>
        `;

    actions.innerHTML = `
        <button class="ordo-onboarding-skip"
            data-onboarding-action="skip">
            Ignorar
        </button>

        <div style="display:flex; gap:8px;">
            ${backButton}
            ${nextButton}
        </div>
    `;
}


// GUARDAR A CONCLUSÃO NO SUPABASE
async function saveOnboardingCompletion() {

    try {

        const { data: profileData, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("preferences")
                .eq("user_id", onboardingUserId)
                .single();

        if (profileError) throw profileError;

        const updatedPreferences = {
            ...(profileData.preferences || {}),
            onboardingCompleted: true
        };

        const { error } = await supabaseClient
            .from("profiles")
            .update({
                preferences: updatedPreferences
            })
            .eq("user_id", onboardingUserId);

        if (error) throw error;

    } catch (error) {

        console.error("Erro ao guardar o onboarding:", error);

    }
}


// CONCLUIR OU IGNORAR O TUTORIAL
async function finishOnboarding() {

    const overlay = document.getElementById("ordo-onboarding-overlay");

    if (overlay) {
        overlay.hidden = true;
    }

    await saveOnboardingCompletion();

}


// ABRIR O TUTORIAL
function openOnboarding() {

    onboardingCurrentStep = -1;

    createOnboardingModal();
    renderOnboardingStep();

}




function addOnboardingReplayButton() {

    const replayButton = document.getElementById("replay-onboarding");

    if (!replayButton || replayButton.dataset.onboardingBound === "true") {
        return;
    }

    replayButton.addEventListener("click", openOnboarding);

    replayButton.dataset.onboardingBound = "true";
}




// INICIALIZAR O ONBOARDING DO UTILIZADOR
function initializeOnboarding(preferences, userId) {

    onboardingUserId = userId;

    createOnboardingModal();
    addOnboardingReplayButton();

    if (preferences?.onboardingCompleted !== true) {
        openOnboarding();
    }

}



// CARREGAR PERFIL DO ALUNO
async function loadProfile(userId) {


    /* =====================================
    ORDO — PERSONALIZAÇÃO DA APARÊNCIA
    ===================================== */

    const defaultAppearance = {
        theme: "light",
        accent: "brown"
    };

    let currentAppearance = { ...defaultAppearance };

    
    const appearancePalettes = {
        brown: {
            light: {
                primary: "#705137",
                hover: "#5D422D",
                accent: "#A9825D",
                bg: "#F1E9DF",
                surface: "#FAF6F0",
                surfaceAlt: "#EAE0D4",
                border: "#DED1C1",
                borderStrong: "#CDBBA5"
            },
            dark: {
                primary: "#C6A17D",
                hover: "#D8B590",
                accent: "#B99068",
                bg: "#211C18",
                surface: "#2B241F",
                surfaceAlt: "#352C25",
                border: "#493B30",
                borderStrong: "#5B493A"
            }
        },

        sage: {
            light: {
                primary: "#55745A",
                hover: "#405D45",
                accent: "#78977C",
                bg: "#EAF0E8",
                surface: "#F7FAF5",
                surfaceAlt: "#DFE9DC",
                border: "#D1DDCE",
                borderStrong: "#B9CBB7"
            },
            dark: {
                primary: "#A1C2A3",
                hover: "#B5D2B6",
                accent: "#91B394",
                bg: "#1B211C",
                surface: "#252D26",
                surfaceAlt: "#2E392F",
                border: "#3D4B3F",
                borderStrong: "#526654"
            }
        },

        blue: {
            light: {
                primary: "#52738D",
                hover: "#3D5D76",
                accent: "#7899B3",
                bg: "#E9F0F5",
                surface: "#F6F9FC",
                surfaceAlt: "#DDE8F0",
                border: "#CFDDE8",
                borderStrong: "#B5C9D8"
            },
            dark: {
                primary: "#9BBBD5",
                hover: "#B1CBE0",
                accent: "#91ADC1",
                bg: "#1A2026",
                surface: "#242D35",
                surfaceAlt: "#2D3943",
                border: "#3D4B57",
                borderStrong: "#526675"
            }
        },

        terracotta: {
            light: {
                primary: "#A7654D",
                hover: "#8D503B",
                accent: "#C08066",
                bg: "#F4EBE6",
                surface: "#FCF7F3",
                surfaceAlt: "#EEDFD7",
                border: "#E2CFC4",
                borderStrong: "#D2B6A8"
            },
            dark: {
                primary: "#D9A18A",
                hover: "#E5B49F",
                accent: "#C98F78",
                bg: "#241D1A",
                surface: "#302521",
                surfaceAlt: "#3B2D27",
                border: "#4E3A31",
                borderStrong: "#674B3D"
            }
        },

        wine: {
            light: {
                primary: "#80566C",
                hover: "#694356",
                accent: "#A4778D",
                bg: "#F1EAF0",
                surface: "#FAF6F9",
                surfaceAlt: "#E9DDE6",
                border: "#DCCBD7",
                borderStrong: "#C9B1C1"
            },
            dark: {
                primary: "#C9A0B6",
                hover: "#DAB5C8",
                accent: "#B990A7",
                bg: "#231C22",
                surface: "#30252D",
                surfaceAlt: "#3B2D38",
                border: "#4D3A49",
                borderStrong: "#654B60"
            }
        }
    };


    // APLICAR TEMA E PALETA

    function applyAppearancePreferences(preferences = {}) {

        const theme = ["light", "dark"].includes(preferences.theme)
            ? preferences.theme
            : "light";

        const accent = appearancePalettes[preferences.accent]
            ? preferences.accent
            : "brown";

        currentAppearance = { theme, accent };

        const root = document.documentElement;

        root.setAttribute("data-theme", theme);

        const colors = appearancePalettes[accent][theme];

        root.style.setProperty("--ordo-primary", colors.primary);
        root.style.setProperty("--ordo-primary-hover", colors.hover);
        root.style.setProperty("--ordo-accent", colors.accent);

        root.style.setProperty("--ordo-bg", colors.bg);
        root.style.setProperty("--ordo-surface", colors.surface);
        root.style.setProperty("--ordo-surface-alt", colors.surfaceAlt);
        root.style.setProperty("--ordo-border", colors.border);
        root.style.setProperty("--ordo-border-strong", colors.borderStrong);

        document.querySelectorAll("[data-theme-choice]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.themeChoice === theme
            );
        });

        document.querySelectorAll("[data-palette]").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.palette === accent
            );
        });
    }



        
    // GUARDAR PREFERÊNCIAS NO SUPABASE
    async function saveAppearancePreferences() {

        const message = document.getElementById("appearance-message");

        try {

            const { data: { user }, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                if (message) {
                    message.textContent = "Inicia sessão para guardar as preferências.";
                }
                return;
            }

            // OBTER AS PREFERÊNCIAS JÁ GUARDADAS
            const { data: profileData, error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .select("preferences")
                    .eq("user_id", user.id)
                    .single();

            if (profileError) throw profileError;

            // PRESERVAR AS PREFERÊNCIAS EXISTENTES
            const updatedPreferences = {
                ...(profileData.preferences || {}),
                ...currentAppearance
            };

            // ATUALIZAR SEM APAGAR OUTRAS DEFINIÇÕES
            const { error } = await supabaseClient
                .from("profiles")
                .update({
                    preferences: updatedPreferences
                })
                .eq("user_id", user.id);

            if (error) throw error;

            if (message) {
                message.textContent = "Preferências guardadas com sucesso!";
            }

        } catch (error) {

            console.error("Erro ao guardar aparência:", error);

            if (message) {
                message.textContent = "Não foi possível guardar as preferências.";
            }

        }

    }



    // ESCOLHER TEMA

    document.querySelectorAll("[data-theme-choice]").forEach(button => {

        button.addEventListener("click", async () => {

            currentAppearance.theme = button.dataset.themeChoice;

            applyAppearancePreferences(currentAppearance);

            await saveAppearancePreferences();

        });

    });


    // ESCOLHER PALETA

    document.querySelectorAll("[data-palette]").forEach(button => {

        button.addEventListener("click", async () => {

            currentAppearance.accent = button.dataset.palette;

            applyAppearancePreferences(currentAppearance);

            await saveAppearancePreferences();

        });

    });



    const { data, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

    if (error) {

        console.error("Erro ao carregar perfil:", error.message);

        // LIMPAR CAMPOS DO PERFIL
        document.getElementById("profile-name").value = "";
        document.getElementById("profile-username").value = "";
        document.getElementById("profile-school").value = "";
        document.getElementById("profile-year").value = "";
        document.getElementById("profile-course").value = "";

        syncSidebarProfile("O teu perfil");

        return;
    }

    // CARREGAR PREFERÊNCIAS DE APARÊNCIA

    applyAppearancePreferences(data.preferences);
    initializeOnboarding(data.preferences, userId);

    // CARREGAR OBJETIVO ACADÉMICO
    const academicTarget = data.preferences?.academicTarget;

    window.ordoAcademicTarget =
        typeof academicTarget === "number" &&
        academicTarget >= 0 &&
        academicTarget <= 20
            ? academicTarget
            : null;

    if (typeof academicTarget === "number") {

        const targetValue = document.getElementById("academic-target-value");
        const targetDescription = document.getElementById("academic-target-description");

        if (targetValue) {
            targetValue.textContent =
                `Meta definida: ${academicTarget}/20 valores`;
        }

        if (targetDescription) {
            targetDescription.textContent =
                "O teu objetivo académico está guardado.";
        }

    }

    // PREENCHER INFORMAÇÕES PESSOAIS
    document.getElementById("profile-name").value = data.display_name || "";
    document.getElementById("profile-username").value = data.username || "";
    document.getElementById("profile-school").value = data.school || "";
    document.getElementById("profile-year").value = data.school_year || "";
    document.getElementById("profile-course").value = data.course || "";

    // ATUALIZAR CARTÃO DE IDENTIDADE
    const displayName = data.display_name || "Aluno";
    const username = data.username || "utilizador";

    document.getElementById("profile-display-name").textContent = displayName;
    document.getElementById("profile-display-username").textContent = "@" + username;

    document.getElementById("profile-avatar").textContent =
        displayName.charAt(0).toUpperCase();

    // INICIALIZAR SIDEBAR
    syncSidebarProfile(displayName);

    const { data: userData } = await supabaseClient.auth.getUser();

    // DATA DE REGISTO
    const createdAt = userData.user?.created_at;

    if (createdAt) {

        const registrationDate = new Date(createdAt);

        document.getElementById("profile-created-at").textContent =
            "Membro desde " + registrationDate.toLocaleDateString("pt-PT", {
                month: "long",
                year: "numeric"
            });
    }

    // EMAIL
    document.getElementById("profile-email").textContent =
        userData.user?.email || "";

    // CARREGAR FOTOGRAFIA
    const avatar = document.getElementById("profile-avatar");
    const avatarImage = document.getElementById("profile-avatar-image");

    avatarImage.hidden = true;
    avatar.hidden = false;

    if (data.avatar_url) {

        const { data: imageData, error: imageError } = await supabaseClient
            .storage
            .from("avatars")
            .createSignedUrl(data.avatar_url, 3600);

        if (!imageError && imageData?.signedUrl) {

            avatarImage.src = imageData.signedUrl;
            avatarImage.hidden = false;
            avatar.hidden = true;

            // SINCRONIZAR FOTOGRAFIA NA SIDEBAR
            syncSidebarProfile(displayName, imageData.signedUrl);

        } else {

            avatarImage.hidden = true;
            avatar.hidden = false;

            syncSidebarProfile(displayName);
        }

    } else {

        // UTILIZADOR SEM FOTOGRAFIA
        avatarImage.removeAttribute("src");
        avatarImage.hidden = true;
        avatar.hidden = false;

        syncSidebarProfile(displayName);
    }
}



// GUARDAR PERFIL
const saveProfileButton = document.getElementById("save-profile");

saveProfileButton.addEventListener("click", async () => {

    const message = document.getElementById("profile-message");

    const name = document.getElementById("profile-name").value.trim();
    const username = document.getElementById("profile-username").value.trim().toLowerCase();
    const school = document.getElementById("profile-school").value.trim();
    const year = document.getElementById("profile-year").value;
    const course = document.getElementById("profile-course").value.trim();

    if (!name || !username) {
        message.textContent = "Preenche o nome e o nome de utilizador.";
        return;
    }

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        message.textContent = "O nome de utilizador deve ter 3 a 20 caracteres, usando letras, números ou _.";
        return;
    }

    saveProfileButton.disabled = true;
    message.textContent = "A guardar...";

    try {
        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        const { error } = await supabaseClient
            .from("profiles")
            .update({
                display_name: name,
                username: username,
                school: school || null,
                school_year: year || null,
                course: course || null,
                updated_at: new Date().toISOString()
            })
            .eq("user_id", user.id);

        if (error) throw error;

        message.textContent = "Perfil guardado com sucesso!";

        await loadProfile(user.id);
        
    } catch (error) {
        console.error("Erro ao guardar perfil:", error.message);

        if (error.code === "23505") {
            message.textContent = "Este nome de utilizador já está ocupado.";
        } else {
            message.textContent = "Não foi possível guardar o perfil.";
        }

    } finally {
        saveProfileButton.disabled = false;
    }
});

// CARREGAR NOVA FOTOGRAFIA

const avatarInput = document.getElementById("profile-avatar-input");

avatarInput.addEventListener("change", async () => {

    const file = avatarInput.files[0];

    if (!file) return;

    const message = document.getElementById("profile-message");

    // VALIDAR FORMATO
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
        message.textContent = "Escolhe uma imagem JPG, PNG ou WEBP.";
        avatarInput.value = "";
        return;
    }

    // VALIDAR TAMANHO (2 MB)
    if (file.size > 2 * 1024 * 1024) {
        message.textContent = "A imagem não pode ultrapassar 2 MB.";
        avatarInput.value = "";
        return;
    }

    message.textContent = "A carregar fotografia...";

    try {

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        const filePath = `${user.id}/avatar`;

        // ENVIAR FOTOGRAFIA PARA O STORAGE
        const { error: uploadError } = await supabaseClient
            .storage
            .from("avatars")
            .upload(filePath, file, {
                upsert: true,
                contentType: file.type
            });

        if (uploadError) throw uploadError;

        // GUARDAR CAMINHO NO PERFIL
        const { error: updateError } = await supabaseClient
            .from("profiles")
            .update({ avatar_url: filePath })
            .eq("user_id", user.id);

        if (updateError) throw updateError;

        // ATUALIZAR PERFIL
        await loadProfile(user.id);

        message.textContent = "Fotografia atualizada com sucesso!";

    } catch (error) {

        console.error("Erro ao carregar fotografia:", error);

        message.textContent = "Não foi possível carregar a fotografia.";
    }

    avatarInput.value = "";

});

// ALTERAR PALAVRA-PASSE

const changePasswordButton = document.getElementById("change-password");

changePasswordButton.addEventListener("click", async () => {

    const newPassword = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;
    const message = document.getElementById("password-message");

    // VALIDAR CAMPOS
    if (!newPassword || !confirmPassword) {
        message.textContent = "Preenche os dois campos.";
        return;
    }

    // VALIDAR TAMANHO
    if (newPassword.length < 8) {
        message.textContent = "A palavra-passe deve ter pelo menos 8 caracteres.";
        return;
    }

    // CONFIRMAR PALAVRA-PASSE
    if (newPassword !== confirmPassword) {
        message.textContent = "As palavras-passe não coincidem.";
        return;
    }

    changePasswordButton.disabled = true;
    message.textContent = "A atualizar palavra-passe...";

    try {

        const { error } = await supabaseClient.auth.updateUser({
            password: newPassword
        });

        if (error) throw error;

        message.textContent = "Palavra-passe alterada com sucesso!";

        document.getElementById("new-password").value = "";
        document.getElementById("confirm-password").value = "";

    } catch (error) {

        console.error("Erro ao alterar palavra-passe:", error);

        message.textContent = "Não foi possível alterar a palavra-passe.";

    } finally {

        changePasswordButton.disabled = false;

    }

});

// TERMINAR SESSÃO A PARTIR DO PERFIL

const profileLogoutButton = document.getElementById("profile-logout-button");

profileLogoutButton.addEventListener("click", async () => {

    profileLogoutButton.disabled = true;

    try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) throw error;

        console.log("Sessão terminada a partir do perfil!");

    } catch (error) {
        console.error("Erro ao terminar sessão:", error.message);
        profileLogoutButton.disabled = false;
    }

});