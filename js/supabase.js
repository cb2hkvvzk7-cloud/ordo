
// CONFIGURAÇÃO DO SUPABASE
const SUPABASE_URL = "https://orkhgboxjwjtyxnisgjk.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iuPYIoyOp3sBQ5DKdJVi3Q_KeZIAHHF";

// CRIAR LIGAÇÃO À BASE DE DADOS
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Ligação ao Supabase ORDO configurada!");

// TESTAR LIGAÇÃO À BASE DE DADOS
async function testDatabaseConnection() {
    const { data, error } = await supabaseClient
        .from("grades")
        .select("id")
        .limit(1);

    if (error) {
        console.error("Erro na ligação à base de dados:", error);
        return;
    }

    console.log("Base de dados ORDO acessível!", data);
}

// TESTAR TABELA DE DISPONIBILIDADE
async function testStudyAvailability() {
    const { data, error } = await supabaseClient
        .from("study_availability")
        .select("id, day_of_week, start_time, end_time")
        .limit(1);

    if (error) {
        console.error("ERRO STUDY AVAILABILITY:", error);
        return;
    }

    console.log("Tabela study_availability acessível!", data);
}

// EXECUTAR TESTES
testDatabaseConnection();
testStudyAvailability();
