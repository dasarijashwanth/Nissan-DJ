"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { CATEGORIES, type Category, type Transaction } from "@/lib/types";
import { loadAutoRules, matchAutoRule, saveCustomAutoRule, type AutoRule } from "@/lib/autoRules";
import { toDateInputValue, toStoredDateInputValue, cn } from "@/lib/utils";
import {
  validateTransactionInput,
  type TransactionFieldErrors,
  type TransactionFormValues,
} from "@/lib/validation";

function emptyValues(): TransactionFormValues {
  return {
    title: "",
    amount: "",
    type: "expense",
    category: "",
    date: toDateInputValue(new Date()),
    notes: "",
  };
}

function valuesFromTransaction(transaction: Transaction): TransactionFormValues {
  return {
    title: transaction.title,
    amount: String(transaction.amount),
    type: transaction.type,
    category: transaction.category,
    date: toStoredDateInputValue(transaction.date),
    notes: transaction.notes ?? "",
  };
}

export interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
}

// Remount this component (via a `key` at the call site tied to open + transaction id) to
// reset its state for a new form session, instead of syncing state from props in an effect.
export function TransactionForm({ open, onClose, transaction }: TransactionFormProps) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = !!transaction;

  const [values, setValues] = useState<TransactionFormValues>(() =>
    transaction ? valuesFromTransaction(transaction) : emptyValues()
  );
  const [scope, setScope] = useState<"life" | "vehicle">(() => {
    const existingScope = (transaction as { scope?: string } | null | undefined)?.scope;
    if (existingScope === "vehicle" || existingScope === "life") return existingScope;
    if (typeof document !== "undefined" && document.cookie.includes("trackingMode=vehicle")) return "vehicle";
    return "life";
  });
  const [customCategory, setCustomCategory] = useState(
    () => !!transaction && !CATEGORIES.includes(transaction.category as Category)
  );
  const [errors, setErrors] = useState<TransactionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rules, setRules] = useState<AutoRule[]>(() => loadAutoRules());
  const [matchedRule, setMatchedRule] = useState<AutoRule | null>(null);
  const [saveAsRule, setSaveAsRule] = useState(false);

  function set<K extends keyof TransactionFormValues>(key: K, value: TransactionFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key === "title" && !isEdit) {
      const hit = matchAutoRule(value, rules);
      setMatchedRule(hit);
      if (hit) {
        setScope(hit.scope);
        setCustomCategory(!CATEGORIES.includes(hit.category as Category));
        setValues((prev) => ({
          ...prev,
          title: value,
          category: hit.category,
          ...(hit.type ? { type: hit.type } : {}),
        }));
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const { valid, errors: fieldErrors } = validateTransactionInput(values);
    if (!valid) {
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const url = isEdit ? `/api/transactions/${transaction!.id}` : "/api/transactions";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, scope }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.errors) setErrors(data.errors);
        setFormError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }

      if (saveAsRule && values.title.trim().length >= 2 && values.category.trim()) {
        setRules(
          saveCustomAutoRule({
            keyword: values.title.trim(),
            category: values.category.trim(),
            scope,
            type: values.type === "income" ? "income" : "expense",
          })
        );
      }

      router.refresh();
      onClose();
      toast.success(isEdit ? "Transaction updated" : "Transaction added");
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Transaction" : "Add Transaction"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2">
          {(["expense", "income"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => set("type", type)}
              className={cn(
                "flex-1 rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-colors",
                values.type === type
                  ? type === "income"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                    : "border-red-600 bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                  : "border-black/[0.08] text-text-muted hover:bg-black/[0.04]"
              )}
            >
              {type}
            </button>
          ))}
        </div>
        {errors.type && <p className="-mt-2 text-sm text-red-600 dark:text-red-400">{errors.type}</p>}

        <div>
          <p className="mb-1.5 text-xs font-medium text-text-secondary">Bucket</p>
          <div className="flex gap-2">
            {(
              [
                { key: "life", label: "Daily Life" },
                { key: "vehicle", label: "Car" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setScope(opt.key)}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  scope === opt.key
                    ? opt.key === "vehicle"
                      ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      : "border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                    : "border-black/[0.08] text-text-muted hover:bg-black/[0.04]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Title"
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          error={errors.title}
        />
        {matchedRule && !isEdit && (
          <p className="-mt-2 text-xs text-emerald-700 dark:text-emerald-400">
            Auto-matched rule: <span className="font-medium">{matchedRule.keyword}</span> →{" "}
            {matchedRule.category} ({matchedRule.scope === "vehicle" ? "Car" : "Daily Life"})
          </p>
        )}

        <Input
          label="Amount"
          type="number"
          step="0.01"
          min="0"
          value={values.amount}
          onChange={(e) => set("amount", e.target.value)}
          error={errors.amount}
        />

        {customCategory ? (
          <div className="space-y-1.5">
            <Input
              label="Category"
              value={values.category}
              onChange={(e) => set("category", e.target.value)}
              error={errors.category}
              placeholder="e.g. Gym membership"
            />
            <button
              type="button"
              onClick={() => {
                setCustomCategory(false);
                set("category", "");
              }}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Choose from list instead
            </button>
          </div>
        ) : (
          <Select
            label="Category"
            value={values.category}
            onChange={(e) => {
              if (e.target.value === "__custom__") {
                setCustomCategory(true);
                set("category", "");
              } else {
                set("category", e.target.value);
              }
            }}
            error={errors.category}
          >
            <option value="" disabled>
              Select a category
            </option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
            <option value="__custom__">+ Add new category…</option>
          </Select>
        )}

        <Input
          label="Date"
          type="date"
          value={values.date}
          onChange={(e) => set("date", e.target.value)}
          error={errors.date}
        />

        <Textarea
          label="Notes (optional)"
          value={values.notes}
          onChange={(e) => set("notes", e.target.value)}
        />

        {!isEdit && (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={saveAsRule}
              onChange={(e) => setSaveAsRule(e.target.checked)}
              className="rounded border-black/20"
            />
            Remember this title as an auto-categorization rule
          </label>
        )}

        {formError && <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>}

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" loading={submitting}>
            {isEdit ? "Save Changes" : "Add Transaction"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
