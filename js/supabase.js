
// CONFIGURAÇÃO DO SUPABASE
const SUPABASE_URL = "https://byipocvmuoussrviuosg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_qz68107MZGTtTtP6J6Z6AA_poiFLdv-";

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
        console.error("Erro na ligação à base de dados:", error.message);
        return;
    }

    console.log("Base de dados ORDO acessível!", data);
}

testDatabaseConnection();

