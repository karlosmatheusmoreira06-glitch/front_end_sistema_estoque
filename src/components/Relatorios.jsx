import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowDownCircle,
    ArrowUpCircle,
    BarChart3,
    Boxes,
    Calendar,
    RefreshCw,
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
import "./Relatorios.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/relatorios";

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

const Relatorios = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const [dataInicio, setDataInicio] = useState(() => dataPadraoInicio());
    const [dataFim, setDataFim] = useState(() => dataPadraoFim());
    const [relatorio, setRelatorio] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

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

    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }
        carregarRelatorio(dataPadraoInicio(), dataPadraoFim());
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

    const resumo = relatorio?.resumo;
    const temMovimentacoes = Number(resumo?.total_movimentacoes || 0) > 0;
    const saldo = Number(resumo?.saldo_quantidade || 0);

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
                                                <td>{formatarNumero(item.quantidade_entradas)}</td>
                                                <td>{formatarNumero(item.quantidade_saidas)}</td>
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
