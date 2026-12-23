import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    ArrowDownCircle,
    ArrowUpCircle,
    Boxes,
    ClipboardList,
    DollarSign,
    Package,
    RefreshCw,
    ShoppingCart,
    TrendingDown,
    TrendingUp,
    Wallet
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
import "./Financeiro.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/financeiro";

const formatarNumero = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        maximumFractionDigits: 2
    });

const formatarMoeda = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const formatarDataHora = (valor) => {
    if (!valor) return "-";
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "-";
    return data.toLocaleString("pt-BR");
};

const Financeiro = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const [dados, setDados] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const tratarNaoAutorizado = useCallback(() => {
        localStorage.removeItem("token");
        navigate("/login");
    }, [navigate]);

    const carregarResumo = useCallback(async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setCarregando(true);
        setErro("");

        try {
            const resposta = await fetch(API_URL, {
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
                    const corpo = await resposta.json();
                    mensagem = corpo.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            const corpo = await resposta.json();
            setDados(corpo);
        } catch (error) {
            console.error("Erro ao carregar resumo financeiro:", error);
            setErro(
                error.message || "Erro ao carregar o resumo financeiro."
            );
        } finally {
            setCarregando(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    useEffect(() => {
        carregarResumo();
    }, [carregarResumo]);

    const estoque = dados?.estoque;
    const movimentacoes = dados?.movimentacoes;
    const listas = dados?.listas_compras;

    const dadosBarras = useMemo(() => {
        if (!movimentacoes) return [];

        return [
            {
                name: "Entradas",
                valor: Number(movimentacoes.valor_entradas || 0),
                quantidade: Number(movimentacoes.total_entradas || 0)
            },
            {
                name: "Saídas",
                valor: Number(movimentacoes.valor_saidas || 0),
                quantidade: Number(movimentacoes.total_saidas || 0)
            }
        ];
    }, [movimentacoes]);

    const dadosPizza = useMemo(() => {
        if (!listas) return [];

        return [
            {
                name: "Enviadas ao financeiro",
                value: Number(listas.total_enviadas_financeiro || 0),
                cor: "#16a34a"
            },
            {
                name: "Salvas",
                value: Number(listas.total_salvas || 0),
                cor: "#6366f1"
            }
        ];
    }, [listas]);

    const saldoValor = Number(movimentacoes?.saldo_valor || 0);
    const temMovimentacoes =
        Number(movimentacoes?.total_entradas || 0) +
            Number(movimentacoes?.total_saidas || 0) >
        0;

    return (
        <div className="financeiro-container">
            <div className="financeiro-header">
                <div>
                    <BotaoVoltar />

                    <h1>Financeiro</h1>

                    <p>
                        Visão geral dos valores em estoque, movimentações e
                        listas de compras enviadas ao financeiro.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn-secondary"
                    onClick={carregarResumo}
                    disabled={carregando}
                >
                    <RefreshCw size={16} aria-hidden="true" />
                    {carregando ? "Atualizando..." : "Atualizar"}
                </button>
            </div>

            {erro && (
                <div className="financeiro-erro">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{erro}</span>
                </div>
            )}

            {!dados && carregando && (
                <div className="financeiro-card financeiro-vazio">
                    Carregando dados financeiros...
                </div>
            )}

            {dados && estoque && movimentacoes && listas && (
                <>
                    <section className="financeiro-cards">
                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-verde">
                                <DollarSign size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Valor total em estoque</p>
                                <strong>
                                    {formatarMoeda(estoque.valor_total_estoque)}
                                </strong>
                                <small>Quantidade x preço unitário</small>
                            </div>
                        </article>

                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-azul">
                                <Package size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Total de itens cadastrados</p>
                                <strong>
                                    {formatarNumero(estoque.total_itens)}
                                </strong>
                                <small>
                                    {formatarNumero(
                                        estoque.quantidade_total_estoque
                                    )}{" "}
                                    unidades em estoque
                                </small>
                            </div>
                        </article>

                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-verde">
                                <TrendingUp size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Entradas financeiras</p>
                                <strong>
                                    {formatarMoeda(
                                        movimentacoes.valor_entradas
                                    )}
                                </strong>
                                <small>
                                    {formatarNumero(
                                        movimentacoes.total_entradas
                                    )}{" "}
                                    entradas registradas
                                </small>
                            </div>
                        </article>

                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-vermelho">
                                <TrendingDown size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Saídas financeiras</p>
                                <strong>
                                    {formatarMoeda(movimentacoes.valor_saidas)}
                                </strong>
                                <small>
                                    {formatarNumero(movimentacoes.total_saidas)}{" "}
                                    saídas registradas
                                </small>
                            </div>
                        </article>

                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-roxo">
                                <Wallet size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Saldo financeiro</p>
                                <strong
                                    className={
                                        saldoValor < 0
                                            ? "financeiro-valor-negativo"
                                            : "financeiro-valor-positivo"
                                    }
                                >
                                    {formatarMoeda(saldoValor)}
                                </strong>
                                <small>Entradas menos saídas</small>
                            </div>
                        </article>

                        <article className="financeiro-resumo-card">
                            <span className="financeiro-icone financeiro-icone-laranja">
                                <ClipboardList size={22} aria-hidden="true" />
                            </span>
                            <div>
                                <p>Listas enviadas ao financeiro</p>
                                <strong>
                                    {formatarNumero(
                                        listas.total_enviadas_financeiro
                                    )}
                                </strong>
                                <small>
                                    {formatarNumero(listas.total_salvas)} listas
                                    salvas no total
                                </small>
                            </div>
                        </article>
                    </section>

                    <section className="financeiro-graficos">
                        <article className="financeiro-card financeiro-grafico-grande">
                            <div className="financeiro-card-cabecalho">
                                <h2>Entradas x Saídas (R$)</h2>
                                <span>
                                    Valores totais das movimentações registradas
                                </span>
                            </div>

                            {temMovimentacoes ? (
                                <div className="financeiro-grafico-area">
                                    <ResponsiveContainer width="100%" height={290}>
                                        <BarChart
                                            data={dadosBarras}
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
                                <div className="financeiro-vazio-grafico">
                                    Sem movimentações registradas.
                                </div>
                            )}
                        </article>

                        <article className="financeiro-card financeiro-grafico-pequeno">
                            <div className="financeiro-card-cabecalho">
                                <h2>Listas de compras</h2>
                                <span>Status das listas salvas</span>
                            </div>

                            {Number(listas.total_salvas || 0) > 0 ? (
                                <div className="financeiro-grafico-area financeiro-grafico-area-pizza">
                                    <ResponsiveContainer width="100%" height={270}>
                                        <PieChart>
                                            <Pie
                                                data={dadosPizza}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={56}
                                                outerRadius={92}
                                                paddingAngle={3}
                                            >
                                                {dadosPizza.map((entrada) => (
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
                                <div className="financeiro-vazio-grafico">
                                    Nenhuma lista de compras salva ainda.
                                </div>
                            )}
                        </article>
                    </section>

                    <section className="financeiro-card">
                        <div className="financeiro-card-cabecalho financeiro-cabecalho-lista">
                            <div>
                                <h2>Listas enviadas ao financeiro</h2>
                                <span>
                                    Listas de compras marcadas como enviadas
                                </span>
                            </div>

                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => navigate("/lista-compras")}
                            >
                                <ShoppingCart size={16} aria-hidden="true" />
                                Ver lista de compras
                            </button>
                        </div>

                        {listas.enviadas_ao_financeiro.length === 0 ? (
                            <div className="financeiro-vazio-grafico">
                                Nenhuma lista foi enviada ao financeiro ainda.
                            </div>
                        ) : (
                            <div className="financeiro-tabela-container">
                                <table className="financeiro-tabela">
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
                                        {listas.enviadas_ao_financeiro.map(
                                            (lista) => (
                                                <tr key={lista.id}>
                                                    <td>
                                                        <strong>
                                                            #{lista.id}
                                                        </strong>
                                                    </td>
                                                    <td>{lista.total_itens}</td>
                                                    <td>
                                                        {lista.usuario_nome ||
                                                            "-"}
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

                    {carregando && (
                        <div className="financeiro-atualizando">
                            <RefreshCw size={14} aria-hidden="true" />
                            Atualizando dados financeiros...
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Financeiro;
