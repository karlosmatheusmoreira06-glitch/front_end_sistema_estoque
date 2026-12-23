import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, FileDown, AlertTriangle, ShoppingCart } from "lucide-react";

import BotaoVoltar from "./BotaoVoltar";
import "./ListaCompras.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/itens";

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
        itens: []
    });
    const [quantidades, setQuantidades] = useState({});
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [gerandoPdf, setGerandoPdf] = useState(false);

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
            const itens = Array.isArray(dados.itens) ? dados.itens : [];

            setLista({
                total_itens: Number(dados.total_itens || itens.length),
                itens
            });

            // Preenche a quantidade a comprar com a sugestão (mínimo - atual).
            const quantidadesIniciais = {};
            for (const item of itens) {
                quantidadesIniciais[item.id] = String(item.quantidade_sugerida ?? "");
            }
            setQuantidades(quantidadesIniciais);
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

    const alterarQuantidade = (id, valor) => {
        setQuantidades((anteriores) => ({
            ...anteriores,
            [id]: valor
        }));
    };

    const itensSelecionados = lista.itens.filter(
        (item) => Number(quantidades[item.id]) > 0
    ).length;

    const salvarEGerarPdf = async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setErro("");

        const itensParaEnviar = lista.itens.map((item) => ({
            id: item.id,
            quantidade_compra: Number(quantidades[item.id] ?? 0)
        }));

        const quantidadeInvalida = itensParaEnviar.some(
            (item) =>
                !Number.isFinite(item.quantidade_compra) ||
                item.quantidade_compra < 0
        );

        if (quantidadeInvalida) {
            setErro("Informe quantidades de compra válidas (zero ou positivas).");
            return;
        }

        if (!itensParaEnviar.some((item) => item.quantidade_compra > 0)) {
            setErro("Informe a quantidade de compra de pelo menos um item.");
            return;
        }

        setGerandoPdf(true);

        try {
            const resposta = await fetch(`${API_URL}/lista-compras/pdf`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ itens: itensParaEnviar })
            });

            if (resposta.status === 401) {
                tratarNaoAutorizado();
                return;
            }

            if (!resposta.ok) {
                let mensagem = "Não foi possível gerar o PDF.";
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
            link.download = "lista-de-compras.pdf";
            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Erro ao gerar PDF:", error);
            setErro(error.message || "Erro ao gerar o PDF da lista de compras.");
        } finally {
            setGerandoPdf(false);
        }
    };

    return (
        <div className="lista-compras-container">

            <div className="lista-compras-header">

                <div>
                    <BotaoVoltar />

                    <h1>Lista de Compras</h1>

                    <p>
                        Itens com estoque baixo que precisam ser repostos.
                        Ajuste a quantidade a comprar de cada item e gere o PDF
                        para enviar ao financeiro.
                    </p>
                </div>

                <div className="lista-compras-acoes">
                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={carregarLista}
                        disabled={carregando || gerandoPdf}
                    >
                        <RefreshCw size={16} aria-hidden="true" />
                        Atualizar
                    </button>

                    <button
                        type="button"
                        className="btn-primary"
                        onClick={salvarEGerarPdf}
                        disabled={
                            carregando ||
                            gerandoPdf ||
                            lista.itens.length === 0
                        }
                    >
                        <FileDown size={16} aria-hidden="true" />
                        {gerandoPdf ? "Gerando PDF..." : "Salvar e gerar PDF"}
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
                    <span>Itens selecionados para compra</span>
                    <strong>{itensSelecionados}</strong>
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
                                    <th>Alerta</th>
                                    <th>Estoque atual</th>
                                    <th>Estoque mínimo</th>
                                    <th>Comprar</th>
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
                                                    Abrir referência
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

                                        <td>
                                            <div className="lista-compras-compra-campo">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    inputMode="decimal"
                                                    value={quantidades[item.id] ?? ""}
                                                    onChange={(e) =>
                                                        alterarQuantidade(item.id, e.target.value)
                                                    }
                                                    aria-label={`Quantidade a comprar de ${item.nome}`}
                                                />
                                                <span>{item.unidade_medida}</span>
                                            </div>
                                            <small className="lista-compras-sugestao">
                                                Sugestão: {formatarNumero(item.quantidade_sugerida)}{" "}
                                                {item.unidade_medida}
                                            </small>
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
