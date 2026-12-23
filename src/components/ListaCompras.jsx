import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    RefreshCw,
    FileDown,
    AlertTriangle,
    ShoppingCart,
    CheckCircle2,
    Send
} from "lucide-react";

import BotaoVoltar from "./BotaoVoltar";
import { formatarQuantidade, unidadeInteira } from "../utils/unidade";
import "./ListaCompras.css";

const API_URL = "https://sistema-estoque-resourcify.onrender.com/itens";
const LISTAS_URL = "https://sistema-estoque-resourcify.onrender.com/listas-compras";

const formatarNumero = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const formatarDataHora = (valor) => {
    if (!valor) {
        return "-";
    }
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) {
        return "-";
    }
    return data.toLocaleString("pt-BR");
};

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
    const [mensagemSucesso, setMensagemSucesso] = useState("");
    const [gerandoPdf, setGerandoPdf] = useState(false);

    const [listasSalvas, setListasSalvas] = useState([]);
    const [carregandoHistorico, setCarregandoHistorico] = useState(true);
    const [processandoListaId, setProcessandoListaId] = useState(null);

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
                const sugestao = item.quantidade_sugerida;
                quantidadesIniciais[item.id] = unidadeInteira(item.unidade_medida)
                    ? String(Math.round(Number(sugestao ?? 0)))
                    : String(sugestao ?? "");
            }
            setQuantidades(quantidadesIniciais);
        } catch (error) {
            console.error("Erro ao carregar lista de compras:", error);
            setErro(error.message || "Erro ao carregar a lista de compras.");
        } finally {
            setCarregando(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    const carregarHistorico = useCallback(async () => {
        if (!token) {
            return;
        }

        setCarregandoHistorico(true);

        try {
            const resposta = await fetch(LISTAS_URL, {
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
                throw new Error("Não foi possível carregar as listas salvas.");
            }

            const dados = await resposta.json();
            setListasSalvas(Array.isArray(dados) ? dados : []);
        } catch (error) {
            console.error("Erro ao carregar histórico de listas:", error);
            setErro(error.message || "Erro ao carregar as listas salvas.");
        } finally {
            setCarregandoHistorico(false);
        }
    }, [navigate, token, tratarNaoAutorizado]);

    useEffect(() => {
        carregarLista();
        carregarHistorico();
    }, [carregarLista, carregarHistorico]);

    const alterarQuantidade = (id, valor) => {
        setQuantidades((anteriores) => ({
            ...anteriores,
            [id]: valor
        }));
    };

    const itensSelecionados = lista.itens.filter(
        (item) => Number(quantidades[item.id]) > 0
    ).length;

    const baixarPdfListaSalva = async (id) => {
        const resposta = await fetch(`${LISTAS_URL}/${id}/pdf`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (resposta.status === 401) {
            tratarNaoAutorizado();
            throw new Error("Sua sessão expirou. Faça login novamente.");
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
        link.download = `lista-de-compras-${id}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    };

    const salvarEGerarPdf = async () => {
        if (!token) {
            navigate("/login");
            return;
        }

        setErro("");
        setMensagemSucesso("");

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

        const itemComDecimal = lista.itens.find(
            (item) =>
                unidadeInteira(item.unidade_medida) &&
                !Number.isInteger(Number(quantidades[item.id] ?? 0))
        );

        if (itemComDecimal) {
            setErro(
                `O item "${itemComDecimal.nome}" é medido em ${itemComDecimal.unidade_medida} e aceita apenas quantidade inteira.`
            );
            return;
        }

        if (!itensParaEnviar.some((item) => item.quantidade_compra > 0)) {
            setErro("Informe a quantidade de compra de pelo menos um item.");
            return;
        }

        setGerandoPdf(true);

        try {
            const resposta = await fetch(LISTAS_URL, {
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
                let mensagem = "Não foi possível salvar a lista de compras.";
                try {
                    const dados = await resposta.json();
                    mensagem = dados.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            const listaSalva = await resposta.json();

            await baixarPdfListaSalva(listaSalva.id);

            setMensagemSucesso(
                `Lista #${listaSalva.id} salva e PDF gerado com sucesso.`
            );

            await carregarHistorico();
        } catch (error) {
            console.error("Erro ao salvar lista/gerar PDF:", error);
            setErro(error.message || "Erro ao salvar a lista de compras.");
        } finally {
            setGerandoPdf(false);
        }
    };

    const baixarPdfSalvo = async (id) => {
        setErro("");
        setProcessandoListaId(id);

        try {
            await baixarPdfListaSalva(id);
        } catch (error) {
            console.error("Erro ao baixar PDF da lista salva:", error);
            setErro(error.message || "Erro ao baixar o PDF da lista.");
        } finally {
            setProcessandoListaId(null);
        }
    };

    const enviarAoFinanceiro = async (id) => {
        setErro("");
        setMensagemSucesso("");
        setProcessandoListaId(id);

        try {
            const resposta = await fetch(`${LISTAS_URL}/${id}/status`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status: "ENVIADA_AO_FINANCEIRO" })
            });

            if (resposta.status === 401) {
                tratarNaoAutorizado();
                return;
            }

            if (!resposta.ok) {
                let mensagem = "Não foi possível atualizar o status da lista.";
                try {
                    const dados = await resposta.json();
                    mensagem = dados.mensagem || mensagem;
                } catch {
                    // resposta sem JSON: mantém a mensagem padrão
                }
                throw new Error(mensagem);
            }

            setMensagemSucesso(`Lista #${id} marcada como enviada ao financeiro.`);
            await carregarHistorico();
        } catch (error) {
            console.error("Erro ao enviar lista ao financeiro:", error);
            setErro(error.message || "Erro ao enviar a lista ao financeiro.");
        } finally {
            setProcessandoListaId(null);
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
                        Ajuste a quantidade a comprar, salve a lista e gere o PDF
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
                        {gerandoPdf ? "Salvando..." : "Salvar e gerar PDF"}
                    </button>
                </div>

            </div>

            {erro && (
                <div className="lista-compras-erro">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{erro}</span>
                </div>
            )}

            {mensagemSucesso && (
                <div className="lista-compras-sucesso">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>{mensagemSucesso}</span>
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
                                            {formatarQuantidade(
                                                item.quantidade,
                                                item.unidade_medida
                                            )}{" "}
                                            {item.unidade_medida}
                                        </td>

                                        <td>
                                            {formatarQuantidade(
                                                item.estoque_minimo,
                                                item.unidade_medida
                                            )}{" "}
                                            {item.unidade_medida}
                                        </td>

                                        <td>
                                            <div className="lista-compras-compra-campo">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step={
                                                        unidadeInteira(item.unidade_medida)
                                                            ? "1"
                                                            : "0.01"
                                                    }
                                                    inputMode={
                                                        unidadeInteira(item.unidade_medida)
                                                            ? "numeric"
                                                            : "decimal"
                                                    }
                                                    value={quantidades[item.id] ?? ""}
                                                    onChange={(e) =>
                                                        alterarQuantidade(item.id, e.target.value)
                                                    }
                                                    aria-label={`Quantidade a comprar de ${item.nome}`}
                                                />
                                                <span>{item.unidade_medida}</span>
                                            </div>
                                            <small className="lista-compras-sugestao">
                                                Sugestão:{" "}
                                                {formatarQuantidade(
                                                    item.quantidade_sugerida,
                                                    item.unidade_medida
                                                )}{" "}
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

            <div className="lista-compras-card lista-compras-historico">

                <div className="lista-compras-card-cabecalho">
                    <div>
                        <h2>Listas salvas</h2>
                        <span>
                            {listasSalvas.length}{" "}
                            {listasSalvas.length === 1 ? "lista" : "listas"}
                        </span>
                    </div>

                    <button
                        type="button"
                        className="btn-secondary btn-pequeno"
                        onClick={carregarHistorico}
                        disabled={carregandoHistorico}
                    >
                        <RefreshCw size={14} aria-hidden="true" />
                        Atualizar
                    </button>
                </div>

                {carregandoHistorico ? (

                    <div className="lista-compras-vazio">
                        Carregando listas salvas...
                    </div>

                ) : listasSalvas.length === 0 ? (

                    <div className="lista-compras-vazio">
                        Nenhuma lista salva ainda.
                    </div>

                ) : (

                    <div className="lista-compras-tabela-container">
                        <table className="lista-compras-tabela">
                            <thead>
                                <tr>
                                    <th>Lista</th>
                                    <th>Data</th>
                                    <th>Itens</th>
                                    <th>Salva por</th>
                                    <th>Status</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>

                            <tbody>
                                {listasSalvas.map((listaSalva) => {
                                    const enviada =
                                        listaSalva.status === "ENVIADA_AO_FINANCEIRO";

                                    return (
                                        <tr key={listaSalva.id}>
                                            <td>
                                                <strong>#{listaSalva.id}</strong>
                                            </td>

                                            <td>
                                                {formatarDataHora(listaSalva.data_criacao)}
                                            </td>

                                            <td>{listaSalva.total_itens}</td>

                                            <td>
                                                {listaSalva.usuario_nome || "-"}
                                            </td>

                                            <td>
                                                <span
                                                    className={`lista-compras-status ${
                                                        enviada
                                                            ? "lista-compras-status-enviada"
                                                            : "lista-compras-status-salva"
                                                    }`}
                                                >
                                                    {enviada
                                                        ? "Enviada ao financeiro"
                                                        : "Salva"}
                                                </span>
                                                {enviada && listaSalva.data_envio_financeiro && (
                                                    <small className="lista-compras-data-envio">
                                                        em {formatarDataHora(listaSalva.data_envio_financeiro)}
                                                    </small>
                                                )}
                                            </td>

                                            <td>
                                                <div className="lista-compras-historico-acoes">
                                                    <button
                                                        type="button"
                                                        className="btn-secondary btn-pequeno"
                                                        onClick={() =>
                                                            baixarPdfSalvo(listaSalva.id)
                                                        }
                                                        disabled={
                                                            processandoListaId === listaSalva.id
                                                        }
                                                    >
                                                        <FileDown size={14} aria-hidden="true" />
                                                        PDF
                                                    </button>

                                                    {!enviada && (
                                                        <button
                                                            type="button"
                                                            className="btn-primary btn-pequeno"
                                                            onClick={() =>
                                                                enviarAoFinanceiro(listaSalva.id)
                                                            }
                                                            disabled={
                                                                processandoListaId === listaSalva.id
                                                            }
                                                        >
                                                            <Send size={14} aria-hidden="true" />
                                                            Enviar ao financeiro
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                )}

            </div>

        </div>
    );
};

export default ListaCompras;
