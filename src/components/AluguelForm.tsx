"use client";

import { useActionState, useMemo, useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { FORMAS_PAGAMENTO } from "@/lib/types";
import type { Aluguel, Cliente } from "@/lib/types";

interface FormState {
  error?: string;
}

function parseNumero(valor: string): number {
  const n = Number(valor.trim().replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function toInput(valor: number | null | undefined): string {
  if (valor == null) return "";
  return String(Number(valor.toFixed(2))).replace(".", ",");
}

function soNumero(valor: string): string {
  return valor.replace(/[^\d.,]/g, "");
}

export function AluguelForm({
  clientes,
  aluguel,
  action,
  submitLabel,
}: {
  clientes: Pick<Cliente, "id" | "nome" | "cpf_cnpj" | "endereco">[];
  aluguel?: Aluguel;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clienteFiltro, setClienteFiltro] = useState("");
  const [quantidade, setQuantidade] = useState(String(aluguel?.quantidade_latoes ?? 1));
  const [valorUnitario, setValorUnitario] = useState(toInput(aluguel?.valor_unitario));
  const [valorTotal, setValorTotal] = useState(toInput(aluguel?.valor_total));
  const [totalEditadoManualmente, setTotalEditadoManualmente] = useState(
    aluguel != null &&
      aluguel.valor_total != null &&
      aluguel.valor_total !== (aluguel.valor_unitario ?? 0) * aluguel.quantidade_latoes
  );
  const [endereco, setEndereco] = useState(aluguel?.endereco_obra ?? "");
  const [enderecoEditado, setEnderecoEditado] = useState(Boolean(aluguel?.endereco_obra));

  function selecionarCliente(clienteId: string) {
    if (enderecoEditado) return;
    const cliente = clientes.find((c) => c.id === clienteId);
    setEndereco(cliente?.endereco ?? "");
  }

  const clientesFiltrados = useMemo(() => {
    if (!clienteFiltro) return clientes;
    const termo = clienteFiltro.toLowerCase();
    return clientes.filter(
      (c) => c.nome.toLowerCase().includes(termo) || (c.cpf_cnpj ?? "").includes(termo)
    );
  }, [clientes, clienteFiltro]);

  function recalcTotal(qtd: string, unit: string) {
    if (totalEditadoManualmente) return;
    if (unit.trim() === "") return setValorTotal("");
    setValorTotal(toInput(parseNumero(qtd) * parseNumero(unit)));
  }

  return (
    <form action={formAction} className="space-y-4 max-w-2xl">
      <Field label="Cliente" required>
        <Input
          placeholder="Buscar cliente por nome ou CPF/CNPJ..."
          value={clienteFiltro}
          onChange={(e) => setClienteFiltro(e.target.value)}
          className="mb-2"
        />
        <Select
          name="cliente_id"
          required
          defaultValue={aluguel?.cliente_id ?? ""}
          onChange={(e) => selecionarCliente(e.target.value)}
        >
          <option value="" disabled>
            Selecione um cliente
          </option>
          {clientesFiltrados.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome} {c.cpf_cnpj ? `- ${c.cpf_cnpj}` : ""}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Endereço da Obra" required>
        <Input
          name="endereco_obra"
          required
          value={endereco}
          onChange={(e) => {
            setEndereco(e.target.value);
            setEnderecoEditado(e.target.value !== "");
          }}
        />
        <p className="mt-1 text-xs text-gray-400">
          Preenchido com o endereço do cliente ao selecioná-lo; você pode editar.
        </p>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Data de Entrega" required>
          <Input type="date" name="data_entrega" required defaultValue={aluguel?.data_entrega} />
        </Field>
        <Field label="Data Prevista de Recolhimento">
          <Input
            type="date"
            name="data_prevista_recolhimento"
            defaultValue={aluguel?.data_prevista_recolhimento ?? ""}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Quantidade de Latões" required>
          <Input
            inputMode="numeric"
            required
            value={quantidade}
            onChange={(e) => {
              const qtd = e.target.value.replace(/\D/g, "");
              setQuantidade(qtd);
              recalcTotal(qtd, valorUnitario);
            }}
          />
          <input type="hidden" name="quantidade_latoes" value={Math.max(1, parseNumero(quantidade))} />
        </Field>
        <Field label="Valor Unitário (R$)">
          <Input
            inputMode="decimal"
            placeholder="0,00"
            value={valorUnitario}
            onChange={(e) => {
              const v = soNumero(e.target.value);
              setValorUnitario(v);
              recalcTotal(quantidade, v);
            }}
          />
          <input
            type="hidden"
            name="valor_unitario"
            value={valorUnitario.trim() === "" ? "" : parseNumero(valorUnitario)}
          />
        </Field>
        <Field label="Valor Total (R$)">
          <Input
            inputMode="decimal"
            placeholder="0,00"
            value={valorTotal}
            onChange={(e) => {
              setTotalEditadoManualmente(true);
              setValorTotal(soNumero(e.target.value));
            }}
          />
          <input
            type="hidden"
            name="valor_total"
            value={valorTotal.trim() === "" ? "" : parseNumero(valorTotal)}
          />
        </Field>
      </div>

      <Field label="Forma de Pagamento">
        <Select name="forma_pagamento" defaultValue={aluguel?.forma_pagamento ?? ""}>
          <option value="">Selecione</option>
          {FORMAS_PAGAMENTO.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Observações">
        <Textarea name="observacoes" rows={3} defaultValue={aluguel?.observacoes ?? ""} />
      </Field>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : submitLabel}
      </Button>
    </form>
  );
}
