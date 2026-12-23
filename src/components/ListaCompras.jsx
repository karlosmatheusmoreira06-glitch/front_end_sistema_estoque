import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, FileDown, AlertTriangle, ShoppingCart } from "lucide-react";

import BotaoVoltar from "./BotaoVoltar";
import "./ListaCompras.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/itens";

const formatarMoeda = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const formatarNumero = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const ListaCompras = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    const [lista, setLista] = useState({
        total_itens: 0,
        valor_total_estimado: 0,
        itens: []
    });
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [baixandoPdf, setBaixandoPdf] = useState(false);

    const tratarNaoAutorizado = useCallback(() => {
        localStorage.removeItem("token");
        navigate("/login");
    }, [navigate]);

    const carregarLista = useCallback(async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setCarregando(true);
        setErro("");

        try {
            const resposta = await fetch(`${API_URL}/lista-compras`, {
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
                throw new Error("Não foi possível carregar a lista de compras.");
            }

            const dados = await resposta.json();

            setLista({
                total_itens: Number(dados.total_itens || 0),
                valor_total_estimado: Number(dados.valor_total_estimado || 0),
                itens: Array.isArray(dados.itens) ? dados.itens : []
            });
        } catch (error) {
            console.error("Erro ao carregar lista de compras:", error);
            setErro(error.message || "Erro ao carregar a lista de compras.");
        } finally {
            setCarregando(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    useEffect(() => {
        carregarLista();
    }, [carregarLista]);

    const baixarPdf = async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setBaixandoPdf(true);

        try {
            const resposta = await fetch(`${API_URL}/lista-compras/pdf`, {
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
                throw new Error("Não foi possível gerar o PDF.");
            }

            const blob = await resposta.blob();
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = "lista-de-compras.pdf";
            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Erro ao baixar PDF:", error);
            setErro(error.message || "Erro ao baixar o PDF da lista de compras.");
        } finally {
            setBaixandoPdf(false);
        }
    };

    return (
        <div className="lista-compras-container">

            <div className="lista-compras-header">

                <div>
                    <BotaoVoltar />

                    <h1>Lista de Compras</h1>

                    <p>
                        Itens com estoque baixo que precisam ser repostos,
                        com base no estoque mínimo cadastrado.
                    </p>
                </div>

                <div className="lista-compras-acoes">
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={carregarLista}
                        disabled={carregando}
                    >
                        <RefreshCw size={16} aria-hidden="true" />
                        Atualizar
                    </button>

                    <button
                        type="button"
                        className="btn-primary"
                        onClick={baixarPdf}
                        disabled={baixandoPdf || carregando}
                    >
                        <FileDown size={16} aria-hidden="true" />
                        {baixandoPdf ? "Gerando PDF..." : "Baixar PDF"}
                    </button>
                </div>

            </div>

            {erro && (
                <div className="lista-compras-erro">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{erro}</span>
                </div>
            )}

            <div className="lista-compras-resumo">

                <div className="lista-compras-resumo-card">
                    <span>Itens para repor</span>
                    <strong>{lista.total_itens}</strong>
                </div>

                <div className="lista-compras-resumo-card">
                    <span>Valor total estimado</span>
                    <strong>{formatarMoeda(lista.valor_total_estimado)}</strong>
                </div>

            </div>

            <div className="lista-compras-card">

                <div className="lista-compras-card-cabecalho">
                    <div>
                        <h2>Itens a comprar</h2>
                        <span>
                            {lista.itens.length}{" "}
                            {lista.itens.length === 1 ? "item" : "itens"}
                        </span>
                    </div>
                </div>

                {carregando ? (

                    <div className="lista-compras-vazio">
                        Carregando lista de compras...
                    </div>

                ) : lista.itens.length === 0 ? (

                    <div className="lista-compras-vazio lista-compras-vazio-sucesso">
                        <ShoppingCart size={26} aria-hidden="true" />
                        <p>Nenhum item precisa de reposição no momento.</p>
                    </div>

                ) : (

                    <div className="lista-compras-tabela-container">
                        <table className="lista-compras-tabela">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Status</th>
                                    <th>Estoque atual</th>
                                    <th>Estoque mínimo</th>
                                    <th>Comprar</th>
                                    <th>Valor unitário</th>
                                    <th>Subtotal</th>
                                </tr>
                            </thead>

                            <tbody>
                                {lista.itens.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <strong>{item.nome}</strong>
                                            {item.link_referencia && (
                                                <a
                                                    href={item.link_referencia}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    Ver referência
                                                </a>
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={`lista-compras-status lista-compras-status-${item.status_estoque}`}
                                            >
                                                {item.status_estoque === "repor_urgente"
                                                    ? "Repor urgente"
                                                    : "Atenção"}
                                            </span>
                                        </td>

                                        <td>
                                            {formatarNumero(item.quantidade)}{" "}
                                            {item.unidade_medida}
                                        </td>

                                        <td>
                                            {formatarNumero(item.estoque_minimo)}{" "}
                                            {item.unidade_medida}
                                        </td>

                                        <td className="lista-compras-comprar">
                                            {formatarNumero(item.quantidade_sugerida)}{" "}
                                            {item.unidade_medida}
                                        </td>

                                        <td>{formatarMoeda(item.preco_unitario)}</td>

                                        <td className="lista-compras-subtotal">
                                            {formatarMoeda(item.valor_estimado)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                )}

            </div>

        </div>
    );
};

export default ListaCompras;
