const UNIDADES_INTEIRAS = new Set([
    "unidade",
    "unidades",
    "un",
    "und",
    "unid",
    "par",
    "pares",
    "peca",
    "pecas",
    "pc",
    "pcs",
    "caixa",
    "caixas",
    "cx",
    "kit",
    "kits",
    "pacote",
    "pacotes",
    "pct",
    "saco",
    "sacos",
    "rolo",
    "rolos",
    "lata",
    "latas",
    "frasco",
    "frascos",
    "garrafa",
    "garrafas",
    "disco",
    "discos",
    "folha",
    "folhas",
    "placa",
    "placas"
]);

const normalizar = (unidade) =>
    String(unidade ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

export const unidadeInteira = (unidade) =>
    UNIDADES_INTEIRAS.has(normalizar(unidade));

export const formatarQuantidade = (valor, unidade) => {
    if (unidadeInteira(unidade)) {
        return Math.round(Number(valor || 0)).toLocaleString("pt-BR");
    }
    return Number(valor || 0).toLocaleString("pt-BR", {
        maximumFractionDigits: 2
    });
};
