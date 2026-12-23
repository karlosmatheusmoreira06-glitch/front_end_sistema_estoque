import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowDownCircle,
    ArrowUpCircle,
    BarChart3,
    Boxes,
    Calendar,
    ClipboardList,
    DollarSign,
    FileDown,
    Package,
    RefreshCw,
    ShoppingCart,
    TrendingDown,
    TrendingUp,
    Wallet,
    AlertTriangle
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";

import BotaoVoltar from "./BotaoVoltar";
import { formatarQuantidade, unidadeInteira } from "../utils/unidade";
import "./Relatorios.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/relatorios";
const FINANCEIRO_URL = "https://sistema-estoque-resourcify.onrender.com/financeiro";

const formatarDataInput = (data) => {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
};

const dataPadraoInicio = () => {
    const hoje = new Date();
    const inicio = new Date(hoje);
    inicio.setDate(hoje.getDate() - 29);
    return formatarDataInput(inicio);
};

const dataPadraoFim = () => formatarDataInput(new Date());

const formatarNumero = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        maximumFractionDigits: 2
    });

const formatarMoeda = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const formatarDiaCurto = (data) => {
    if (!data) return "";
    const [, mes, dia] = String(data).split("-");
    return `${dia}/${mes}`;
};

const formatarDataBR = (data) => {
    if (!data) return "";
    const [ano, mes, dia] = String(data).split("-");
    return `${dia}/${mes}/${ano}`;
};

const formatarDataHora = (valor) => {
    if (!valor) return "-";
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "-";
    return data.toLocaleString("pt-BR");
};

const Relatorios = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const [dataInicio, setDataInicio] = useState(() => dataPadraoInicio());
    const [dataFim, setDataFim] = useState(() => dataPadraoFim());
    const [relatorio, setRelatorio] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [gerandoPdf, setGerandoPdf] = useState(false);

    const [financeiro, setFinanceiro] = useState(null);
    const [carregandoFinanceiro, setCarregandoFinanceiro] = useState(true);
    const [erroFinanceiro, setErroFinanceiro] = useState("");

    const tratarNaoAutorizado = useCallback(() => {
        localStorage.removeItem("token");
        navigate("/login");
    }, [navigate]);

    const carregarRelatorio = useCallback(async (inicio, fim) => {
        if (!token) {
            navigate("/login");
            return;
        }

        setCarregando(true);
        setErro("");

        try {
            const params = new URLSearchParams({
                data_inicio: inicio,
                data_fim: fim
            });

            const resposta = await fetch(`${API_URL}?${params.toString()}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            if (resposta.status === 401) {
                tratarNaoAutorizado();
                return;
            }

            if (!resposta.ok) {
                let mensagem = "Não foi possível gerar o relatório.";
                try {
                    const dados = await resposta.json();
                    mensagem = dados.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            const dados = await resposta.json();
            setRelatorio(dados);
        } catch (error) {
            console.error("Erro ao carregar relatório:", error);
            setErro(error.message || "Erro ao carregar o relatório.");
        } finally {
            setCarregando(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    const carregarFinanceiro = useCallback(async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setCarregandoFinanceiro(true);
        setErroFinanceiro("");

        try {
            const resposta = await fetch(FINANCEIRO_URL, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            if (resposta.status === 401) {
                tratarNaoAutorizado();
                return;
            }

            if (!resposta.ok) {
                let mensagem = "Não foi possível carregar o resumo financeiro.";
                try {
                    const dados = await resposta.json();
                    mensagem = dados.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            const dados = await resposta.json();
            setFinanceiro(dados);
        } catch (error) {
            console.error("Erro ao carregar resumo financeiro:", error);
            setErroFinanceiro(
                error.message || "Erro ao carregar o resumo financeiro."
            );
        } finally {
            setCarregandoFinanceiro(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }
        carregarRelatorio(dataPadraoInicio(), dataPadraoFim());
        carregarFinanceiro();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const gerarRelatorio = (e) => {
        e.preventDefault();

        if (!dataInicio || !dataFim) {
            setErro("Informe a data inicial e a data final.");
            return;
        }

        if (dataInicio > dataFim) {
            setErro("A data inicial não pode ser maior que a data final.");
            return;
        }

        carregarRelatorio(dataInicio, dataFim);
    };

    const baixarPdfRelatorio = async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        if (!dataInicio || !dataFim) {
            setErro("Informe a data inicial e a data final.");
            return;
        }

        if (dataInicio > dataFim) {
            setErro("A data inicial não pode ser maior que a data final.");
            return;
        }

        setGerandoPdf(true);
        setErro("");

        try {
            const params = new URLSearchParams({
                data_inicio: dataInicio,
                data_fim: dataFim
            });

            const resposta = await fetch(`${API_URL}/pdf?${params.toString()}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (resposta.status === 401) {
                tratarNaoAutorizado();
                return;
            }

            if (!resposta.ok) {
                let mensagem = "Não foi possível gerar o PDF do relatório.";
                try {
                    const dados = await resposta.json();
                    mensagem = dados.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            const blob = await resposta.blob();
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = `relatorio-${dataInicio}-a-${dataFim}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Erro ao gerar PDF do relatório:", error);
            setErro(error.message || "Erro ao gerar o PDF do relatório.");
        } finally {
            setGerandoPdf(false);
        }
    };

    const aplicarPeriodo = (dias) => {
        const hoje = new Date();
        const inicio = new Date(hoje);

        if (dias === "mes") {
            inicio.setDate(1);
        } else {
            inicio.setDate(hoje.getDate() - (Number(dias) - 1));
        }

        const inicioFormatado = formatarDataInput(inicio);
        const fimFormatado = formatarDataInput(hoje);

        setDataInicio(inicioFormatado);
        setDataFim(fimFormatado);
        carregarRelatorio(inicioFormatado, fimFormatado);
    };

    const dadosGrafico = useMemo(() => {
        const dias = relatorio?.movimentacoes_por_dia || [];
        return dias.map((dia) => ({
            ...dia,
            label: formatarDiaCurto(dia.data)
        }));
    }, [relatorio]);

    const dadosPizza = useMemo(() => {
        const resumo = relatorio?.resumo;
        if (!resumo) return [];

        return [
            {
                name: "Entradas",
                value: Number(resumo.total_entradas || 0),
                cor: "#16a34a"
            },
            {
                name: "Saídas",
                value: Number(resumo.total_saidas || 0),
                cor: "#dc2626"
            }
        ];
    }, [relatorio]);

    const financeiroEstoque = financeiro?.estoque;
    const financeiroMovimentacoes = financeiro?.movimentacoes;
    const financeiroListas = financeiro?.listas_compras;

    const dadosFinanceiroBarras = useMemo(() => {
        if (!financeiroMovimentacoes) return [];

        return [
            {
                name: "Entradas",
                valor: Number(financeiroMovimentacoes.valor_entradas || 0)
            },
            {
                name: "Saídas",
                valor: Number(financeiroMovimentacoes.valor_saidas || 0)
            }
        ];
    }, [financeiroMovimentacoes]);

    const dadosFinanceiroPizza = useMemo(() => {
        if (!financeiroListas) return [];

        return [
            {
                name: "Enviadas ao financeiro",
                value: Number(financeiroListas.total_enviadas_financeiro || 0),
                cor: "#16a34a"
            },
            {
                name: "Salvas",
                value: Number(financeiroListas.total_salvas || 0),
                cor: "#6366f1"
            }
        ];
    }, [financeiroListas]);

    const resumo = relatorio?.resumo;
    const temMovimentacoes = Number(resumo?.total_movimentacoes || 0) > 0;
    const saldo = Number(resumo?.saldo_quantidade || 0);

    const temFinanceiroMovimentacoes =
        Number(financeiroMovimentacoes?.total_entradas || 0) +
            Number(financeiroMovimentacoes?.total_saidas || 0) >
        0;
    const saldoFinanceiroValor = Number(
        financeiroMovimentacoes?.saldo_valor || 0
    );

    return (
        <div className="relatorios-container">

            <div className="relatorios-header">
                <div>
                    <BotaoVoltar />

                    <h1>Relatórios</h1>

                    <p>
                        Acompanhe entradas, saídas e o desempenho do estoque
                        no período escolhido.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn-primary relatorios-pdf-btn"
                    onClick={baixarPdfRelatorio}
                    disabled={gerandoPdf || carregando}
                >
                    <FileDown size={16} aria-hidden="true" />
                    {gerandoPdf ? "Gerando PDF..." : "Gerar Relatório em PDF"}
                </button>
            </div>

            <form className="relatorios-filtros" onSubmit={gerarRelatorio}>
                <div className="relatorios-filtro-campo">
                    <label htmlFor="data-inicio">
                        <Calendar size={14} aria-hidden="true" />
                        Data inicial
                    </label>
                    <input
                        id="data-inicio"
                        type="date"
                        value={dataInicio}
                        max={dataFim || undefined}
                        onChange={(e) => setDataInicio(e.target.value)}
                    />
                </div>

                <span className="relatorios-filtro-separador">até</span>

                <div className="relatorios-filtro-campo">
                    <label htmlFor="data-fim">
                        <Calendar size={14} aria-hidden="true" />
                        Data final
                    </label>
                    <input
                        id="data-fim"
                        type="date"
                        value={dataFim}
                        min={dataInicio || undefined}
                        onChange={(e) => setDataFim(e.target.value)}
                    />
                </div>

                <button
                    type="submit"
                    className="btn-primary"
                    disabled={carregando}
                >
                    <BarChart3 size={16} aria-hidden="true" />
                    {carregando ? "Gerando..." : "Gerar relatório"}
                </button>

                <div className="relatorios-atalhos">
                    <button
                        type="button"
                        className="relatorios-chip"
                        onClick={() => aplicarPeriodo(7)}
                        disabled={carregando}
                    >
                        Últimos 7 dias
                    </button>
                    <button
                        type="button"
                        className="relatorios-chip"
                        onClick={() => aplicarPeriodo(30)}
                        disabled={carregando}
                    >
                        Últimos 30 dias
                    </button>
                    <button
                        type="button"
                        className="relatorios-chip"
                        onClick={() => aplicarPeriodo("mes")}
                        disabled={carregando}
                    >
                        Este mês
                    </button>
                </div>
            </form>

            {erro && (
                <div className="relatorios-erro">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{erro}</span>
                </div>
            )}

            {!relatorio && carregando && (
                <div className="relatorios-card relatorios-vazio">
                    Carregando relatório...
                </div>
            )}

            {relatorio && resumo && (
                <>
                    <div className="relatorios-periodo">
                        Período: <strong>{formatarDataBR(relatorio.periodo.data_inicio)}</strong>{" "}
                        até <strong>{formatarDataBR(relatorio.periodo.data_fim)}</strong>
                        {" "}({relatorio.periodo.dias}{" "}
                        {relatorio.periodo.dias === 1 ? "dia" : "dias"})
                    </div>

                    <section className="relatorios-cards">
                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-verde">
                                <ArrowDownCircle size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Entradas registradas</p>
                                <strong>{formatarNumero(resumo.total_entradas)}</strong>
                                <small>
                                    Quantidade: {formatarNumero(resumo.quantidade_entradas)}
                                </small>
                            </div>
                        </article>

                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-vermelho">
                                <ArrowUpCircle size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Saídas registradas</p>
                                <strong>{formatarNumero(resumo.total_saidas)}</strong>
                                <small>
                                    Quantidade: {formatarNumero(resumo.quantidade_saidas)}
                                </small>
                            </div>
                        </article>

                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-azul">
                                <Boxes size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Saldo do período</p>
                                <strong className={saldo < 0 ? "relatorios-valor-negativo" : "relatorios-valor-positivo"}>
                                    {saldo > 0 ? "+" : ""}
                                    {formatarNumero(saldo)}
                                </strong>
                                <small>Entradas menos saídas (quantidade)</small>
                            </div>
                        </article>

                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-roxo">
                                <BarChart3 size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Itens movimentados</p>
                                <strong>{formatarNumero(resumo.itens_movimentados)}</strong>
                                <small>Itens distintos no período</small>
                            </div>
                        </article>

                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-verde">
                                <Wallet size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Valor das entradas</p>
                                <strong>{formatarMoeda(resumo.valor_entradas)}</strong>
                                <small>Quantidade x preço unitário</small>
                            </div>
                        </article>

                        <article className="relatorios-resumo-card">
                            <span className="relatorios-resumo-icone relatorios-icone-vermelho">
                                <Wallet size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Valor das saídas</p>
                                <strong>{formatarMoeda(resumo.valor_saidas)}</strong>
                                <small>Quantidade x preço unitário</small>
                            </div>
                        </article>
                    </section>

                    <section className="relatorios-graficos">
                        <article className="relatorios-card relatorios-grafico-grande">
                            <div className="relatorios-card-cabecalho">
                                <h2>Movimentações por dia</h2>
                                <span>Entradas e saídas registradas em cada dia</span>
                            </div>

                            {temMovimentacoes ? (
                                <div className="relatorios-grafico-area">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart
                                            data={dadosGrafico}
                                            margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf5" />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fontSize: 12, fill: "#64748b" }}
                                                tickLine={false}
                                                axisLine={{ stroke: "#e2e8f0" }}
                                                minTickGap={18}
                                            />
                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 12, fill: "#64748b" }}
                                                tickLine={false}
                                                axisLine={false}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: 10,
                                                    border: "1px solid #e8edf5",
                                                    boxShadow: "0 8px 20px rgba(15,23,42,0.08)"
                                                }}
                                            />
                                            <Legend />
                                            <Bar
                                                dataKey="entradas"
                                                name="Entradas"
                                                fill="#16a34a"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={36}
                                            />
                                            <Bar
                                                dataKey="saidas"
                                                name="Saídas"
                                                fill="#dc2626"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={36}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="relatorios-vazio-grafico">
                                    Sem movimentações no período selecionado.
                                </div>
                            )}
                        </article>

                        <article className="relatorios-card relatorios-grafico-pequeno">
                            <div className="relatorios-card-cabecalho">
                                <h2>Proporção</h2>
                                <span>Entradas x saídas</span>
                            </div>

                            {temMovimentacoes ? (
                                <div className="relatorios-grafico-area relatorios-grafico-area-pizza">
                                    <ResponsiveContainer width="100%" height={280}>
                                        <PieChart>
                                            <Pie
                                                data={dadosPizza}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={62}
                                                outerRadius={98}
                                                paddingAngle={3}
                                            >
                                                {dadosPizza.map((entrada) => (
                                                    <Cell key={entrada.name} fill={entrada.cor} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: 10,
                                                    border: "1px solid #e8edf5",
                                                    boxShadow: "0 8px 20px rgba(15,23,42,0.08)"
                                                }}
                                            />
                                            <Legend verticalAlign="bottom" />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="relatorios-vazio-grafico">
                                    Sem movimentações no período.
                                </div>
                            )}
                        </article>
                    </section>

                    <section className="relatorios-card">
                        <div className="relatorios-card-cabecalho">
                            <h2>Itens mais movimentados</h2>
                            <span>Ordenados pelo número de movimentações no período</span>
                        </div>

                        {relatorio.itens_mais_movimentados.length === 0 ? (
                            <div className="relatorios-vazio-grafico">
                                Nenhum item movimentado no período selecionado.
                            </div>
                        ) : (
                            <div className="relatorios-tabela-container">
                                <table className="relatorios-tabela">
                                    <thead>
                                        <tr>
                                            <th>Item</th>
                                            <th>Entradas</th>
                                            <th>Saídas</th>
                                            <th>Qtd. entrada</th>
                                            <th>Qtd. saída</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {relatorio.itens_mais_movimentados.map((item) => (
                                            <tr key={item.item_id}>
                                                <td>
                                                    <strong>{item.nome}</strong>
                                                    <small>{item.unidade_medida}</small>
                                                </td>
                                                <td className="relatorios-celula-verde">
                                                    {formatarNumero(item.entradas)}
                                                </td>
                                                <td className="relatorios-celula-vermelha">
                                                    {formatarNumero(item.saidas)}
                                                </td>
                                                <td>
                                                    {formatarQuantidade(
                                                        item.quantidade_entradas,
                                                        item.unidade_medida
                                                    )}
                                                </td>
                                                <td>
                                                    {formatarQuantidade(
                                                        item.quantidade_saidas,
                                                        item.unidade_medida
                                                    )}
                                                </td>
                                                <td>
                                                    <strong>
                                                        {formatarNumero(item.entradas + item.saidas)}
                                                    </strong>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}

            <section className="relatorios-financeiro">
                <div className="relatorios-financeiro-cabecalho">
                    <div>
                        <h2>Financeiro</h2>
                        <p>
                            Visão geral dos valores em estoque, movimentações e
                            listas de compras enviadas ao financeiro.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn-secondary relatorios-financeiro-atualizar"
                        onClick={carregarFinanceiro}
                        disabled={carregandoFinanceiro}
                    >
                        <RefreshCw size={16} aria-hidden="true" />
                        {carregandoFinanceiro ? "Atualizando..." : "Atualizar financeiro"}
                    </button>
                </div>

                {erroFinanceiro && (
                    <div className="relatorios-erro">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <span>{erroFinanceiro}</span>
                    </div>
                )}

                {!financeiro && carregandoFinanceiro && (
                    <div className="relatorios-card relatorios-vazio">
                        Carregando dados financeiros...
                    </div>
                )}

                {financeiro && financeiroEstoque && financeiroMovimentacoes && financeiroListas && (
                    <>
                        <section className="relatorios-cards">
                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-verde">
                                    <DollarSign size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Valor total em estoque</p>
                                    <strong>
                                        {formatarMoeda(financeiroEstoque.valor_total_estoque)}
                                    </strong>
                                    <small>Quantidade x preço unitário</small>
                                </div>
                            </article>

                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-azul">
                                    <Package size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Total de itens cadastrados</p>
                                    <strong>
                                        {formatarNumero(financeiroEstoque.total_itens)}
                                    </strong>
                                    <small>
                                        {formatarNumero(
                                            financeiroEstoque.quantidade_total_estoque
                                        )}{" "}
                                        unidades em estoque
                                    </small>
                                </div>
                            </article>

                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-verde">
                                    <TrendingUp size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Entradas financeiras</p>
                                    <strong>
                                        {formatarMoeda(financeiroMovimentacoes.valor_entradas)}
                                    </strong>
                                    <small>
                                        {formatarNumero(
                                            financeiroMovimentacoes.total_entradas
                                        )}{" "}
                                        entradas registradas
                                    </small>
                                </div>
                            </article>

                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-vermelho">
                                    <TrendingDown size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Saídas financeiras</p>
                                    <strong>
                                        {formatarMoeda(financeiroMovimentacoes.valor_saidas)}
                                    </strong>
                                    <small>
                                        {formatarNumero(
                                            financeiroMovimentacoes.total_saidas
                                        )}{" "}
                                        saídas registradas
                                    </small>
                                </div>
                            </article>

                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-roxo">
                                    <Wallet size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Saldo financeiro</p>
                                    <strong
                                        className={
                                            saldoFinanceiroValor < 0
                                                ? "relatorios-valor-negativo"
                                                : "relatorios-valor-positivo"
                                        }
                                    >
                                        {formatarMoeda(saldoFinanceiroValor)}
                                    </strong>
                                    <small>Entradas menos saídas</small>
                                </div>
                            </article>

                            <article className="relatorios-resumo-card">
                                <span className="relatorios-resumo-icone relatorios-icone-laranja">
                                    <ClipboardList size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Listas enviadas ao financeiro</p>
                                    <strong>
                                        {formatarNumero(
                                            financeiroListas.total_enviadas_financeiro
                                        )}
                                    </strong>
                                    <small>
                                        {formatarNumero(financeiroListas.total_salvas)}{" "}
                                        listas salvas no total
                                    </small>
                                </div>
                            </article>
                        </section>

                        <section className="relatorios-graficos">
                            <article className="relatorios-card relatorios-grafico-grande">
                                <div className="relatorios-card-cabecalho">
                                    <h2>Entradas x Saídas (R$)</h2>
                                    <span>
                                        Valores totais das movimentações registradas
                                    </span>
                                </div>

                                {temFinanceiroMovimentacoes ? (
                                    <div className="relatorios-grafico-area">
                                        <ResponsiveContainer width="100%" height={290}>
                                            <BarChart
                                                data={dadosFinanceiroBarras}
                                                margin={{
                                                    top: 10,
                                                    right: 16,
                                                    left: 8,
                                                    bottom: 0
                                                }}
                                            >
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                    stroke="#e8edf5"
                                                />
                                                <XAxis
                                                    dataKey="name"
                                                    tick={{
                                                        fontSize: 12,
                                                        fill: "#64748b"
                                                    }}
                                                    tickLine={false}
                                                    axisLine={{
                                                        stroke: "#e2e8f0"
                                                    }}
                                                />
                                                <YAxis
                                                    tick={{
                                                        fontSize: 12,
                                                        fill: "#64748b"
                                                    }}
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tickFormatter={(valor) =>
                                                        `R$ ${Number(
                                                            valor || 0
                                                        ).toLocaleString("pt-BR")}`
                                                    }
                                                />
                                                <Tooltip
                                                    formatter={(valor) =>
                                                        formatarMoeda(valor)
                                                    }
                                                    contentStyle={{
                                                        borderRadius: 10,
                                                        border: "1px solid #e8edf5",
                                                        boxShadow:
                                                            "0 8px 20px rgba(15,23,42,0.08)"
                                                    }}
                                                />
                                                <Bar
                                                    dataKey="valor"
                                                    name="Valor (R$)"
                                                    radius={[6, 6, 0, 0]}
                                                    maxBarSize={110}
                                                >
                                                    <Cell fill="#16a34a" />
                                                    <Cell fill="#dc2626" />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    <div className="relatorios-vazio-grafico">
                                        Sem movimentações registradas.
                                    </div>
                                )}
                            </article>

                            <article className="relatorios-card relatorios-grafico-pequeno">
                                <div className="relatorios-card-cabecalho">
                                    <h2>Listas de compras</h2>
                                    <span>Status das listas salvas</span>
                                </div>

                                {Number(financeiroListas.total_salvas || 0) > 0 ? (
                                    <div className="relatorios-grafico-area relatorios-grafico-area-pizza">
                                        <ResponsiveContainer width="100%" height={270}>
                                            <PieChart>
                                                <Pie
                                                    data={dadosFinanceiroPizza}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius={56}
                                                    outerRadius={92}
                                                    paddingAngle={3}
                                                >
                                                    {dadosFinanceiroPizza.map((entrada) => (
                                                        <Cell
                                                            key={entrada.name}
                                                            fill={entrada.cor}
                                                        />
                                                    ))}
                                                </Pie>
                                                <Tooltip
                                                    contentStyle={{
                                                        borderRadius: 10,
                                                        border: "1px solid #e8edf5",
                                                        boxShadow:
                                                            "0 8px 20px rgba(15,23,42,0.08)"
                                                    }}
                                                />
                                                <Legend verticalAlign="bottom" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    <div className="relatorios-vazio-grafico">
                                        Nenhuma lista de compras salva ainda.
                                    </div>
                                )}
                            </article>
                        </section>

                        <section className="relatorios-card">
                            <div className="relatorios-card-cabecalho relatorios-financeiro-cabecalho-lista">
                                <div>
                                    <h2>Listas enviadas ao financeiro</h2>
                                    <span>
                                        Listas de compras marcadas como enviadas
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    className="relatorios-financeiro-lista-btn"
                                    onClick={() => navigate("/lista-compras")}
                                >
                                    <ShoppingCart size={16} aria-hidden="true" />
                                    Ver lista de compras
                                </button>
                            </div>

                            {financeiroListas.enviadas_ao_financeiro.length === 0 ? (
                                <div className="relatorios-vazio-grafico">
                                    Nenhuma lista foi enviada ao financeiro ainda.
                                </div>
                            ) : (
                                <div className="relatorios-tabela-container">
                                    <table className="relatorios-tabela">
                                        <thead>
                                            <tr>
                                                <th>Lista</th>
                                                <th>Itens</th>
                                                <th>Salva por</th>
                                                <th>Data da lista</th>
                                                <th>Enviada em</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {financeiroListas.enviadas_ao_financeiro.map(
                                                (lista) => (
                                                    <tr key={lista.id}>
                                                        <td>
                                                            <strong>#{lista.id}</strong>
                                                        </td>
                                                        <td>{lista.total_itens}</td>
                                                        <td>
                                                            {lista.usuario_nome || "-"}
                                                        </td>
                                                        <td>
                                                            {formatarDataHora(
                                                                lista.data_criacao
                                                            )}
                                                        </td>
                                                        <td>
                                                            {formatarDataHora(
                                                                lista.data_envio_financeiro
                                                            )}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        {carregandoFinanceiro && (
                            <div className="relatorios-atualizando">
                                <RefreshCw size={14} aria-hidden="true" />
                                Atualizando dados financeiros...
                            </div>
                        )}
                    </>
                )}
            </section>

            {relatorio && carregando && (
                <div className="relatorios-atualizando">
                    <RefreshCw size={14} aria-hidden="true" />
                    Atualizando relatório...
                </div>
            )}

        </div>
    );
};

export default Relatorios;
