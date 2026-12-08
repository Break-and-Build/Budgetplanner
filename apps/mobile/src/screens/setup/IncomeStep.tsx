/**
 * SetupRitual Step 1 — Income.
 *
 * "What's coming in this month?"  →  list of named amounts, Add another, total.
 * Continue is disabled until at least one income row has both a name and an
 * amount > 0.
 *
 * Row treatment (v1.2.2+): stacked card with chrome-free fields. The name is
 * a borderless inline text input, the amount is hero-sized typography beside
 * the currency symbol, separated by a thin divider — matches the design
 * canvas's "stacked-card" direction.
 */

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Plus, X } from 'lucide-react-native';
import type { IncomeSource } from '@budgetplanner/core';

import { useTokens } from '../../theme/ThemeProvider';
import { ModalStackShell } from '../../components/ModalStackShell';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AmountDisplay } from '../../components/AmountDisplay';
import { useBudget } from '../../state/BudgetContext';
import { StepHeader } from './StepHeader';
import { newId, type StepProps } from './types';

export function IncomeStep({ step, totalSteps, mode = 'create', form, setForm, onNext, onBack }: StepProps) {
  const t = useTokens();
  const { symbol } = useBudget();

  const total = useMemo(
    () => form.income.reduce((s, i) => s + (i.amount || 0), 0),
    [form.income],
  );

  // A completely blank row (no name AND no amount) is ignored — it neither
  // blocks Continue nor gets saved. A partial row (name but no amount, say)
  // still blocks so the user finishes or clears it. This stops the confusing
  // "phantom ₦0 row" from freezing the flow (tester feedback). Blank rows are
  // stripped centrally at save time in SetupRitual / AdjustPlan.
  const nonEmpty = form.income.filter((i) => i.name.trim() || i.amount > 0);
  const valid =
    nonEmpty.length > 0 && nonEmpty.every((i) => i.name.trim() && i.amount > 0);

  const addRow = () =>
    setForm((f) => ({
      ...f,
      income: [...f.income, { id: newId('i'), name: '', amount: 0 }],
    }));

  const updateRow = (id: string, patch: Partial<IncomeSource>) =>
    setForm((f) => ({
      ...f,
      income: f.income.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));

  const removeRow = (id: string) =>
    setForm((f) => ({ ...f, income: f.income.filter((i) => i.id !== id) }));

  return (
    <ModalStackShell
      step={step}
      totalSteps={totalSteps}
      primaryAction={{
        label: mode === 'edit' ? 'Save' : 'Continue',
        onPress: onNext,
        disabled: !valid,
      }}
      secondaryAction={
        mode === 'edit' || (step ?? 0) > 1 ? { label: mode === 'edit' ? 'Cancel' : 'Back', onPress: onBack } : undefined
      }
    >
      <StepHeader
        step={step}
        totalSteps={totalSteps}
        stepName="Income"
        question="What's coming in this month?"
        mode={mode}
      />

      {/* Stacked cards — chrome-free fields, hero amount, subtle divider. */}
      <View style={{ paddingHorizontal: t.space[4], gap: t.space[3] }}>
        {form.income.map((row) => {
          const share = total > 0 ? Math.round(((row.amount || 0) / total) * 100) : 0;
          return (
            <View
              key={row.id}
              style={{
                padding: t.space[4],
                backgroundColor: t.color.bg.elevated,
                borderRadius: t.radii.lg,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: t.color.border.card,
              }}
            >
              {/* Name row — borderless inline input + remove */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space[2],
                  marginBottom: t.space[3],
                }}
              >
                <TextInput
                  value={row.name}
                  onChangeText={(v) => updateRow(row.id, { name: v })}
                  placeholder="Salary, freelance…"
                  placeholderTextColor={t.color.text.tertiary}
                  allowFontScaling
                  maxFontSizeMultiplier={t.a11y.maxFontScale}
                  accessibilityLabel="Income source name"
                  style={[
                    t.type.headline,
                    {
                      flex: 1,
                      color: t.color.text.primary,
                      paddingVertical: 0,
                      backgroundColor: 'transparent',
                    },
                  ]}
                />
                <Pressable
                  onPress={() => removeRow(row.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${row.name || 'income source'}`}
                  hitSlop={8}
                  style={({ pressed }) => ({
                    width: 32,
                    height: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: t.radii.pill,
                    opacity: pressed ? 0.5 : 1,
                  })}
                >
                  <X size={16} color={t.color.text.tertiary} strokeWidth={2} />
                </Pressable>
              </View>

              {/* Hairline divider between name and amount */}
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  backgroundColor: t.color.border.hairline,
                  marginBottom: t.space[2],
                }}
              />

              {/* Amount — borderless, hero typography */}
              <CurrencyInput
                value={row.amount}
                onChange={(v) => updateRow(row.id, { amount: v })}
                symbol={symbol}
                size="card"
                accessibilityLabel={`Amount for ${row.name || 'income source'}`}
              />

              {/* Share-of-total caption */}
              {share > 0 ? (
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={t.a11y.maxFontScale}
                  style={[
                    t.type.caption1,
                    { color: t.color.text.tertiary, marginTop: t.space[1] },
                  ]}
                >
                  {share}% of total
                </Text>
              ) : null}
            </View>
          );
        })}

        {/* Add another */}
        <Pressable
          onPress={addRow}
          accessibilityRole="button"
          accessibilityLabel="Add another income source"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: t.space[3],
            paddingHorizontal: t.space[3],
            borderRadius: t.radii.lg,
            borderWidth: 1.5,
            borderColor: t.color.brand.base,
            borderStyle: 'dashed',
            backgroundColor: pressed ? t.color.brand.tint : 'transparent',
          })}
        >
          <Plus size={18} color={t.color.brand.base} strokeWidth={2} />
          <Text
            allowFontScaling
            maxFontSizeMultiplier={t.a11y.maxFontScale}
            style={[
              t.type.subhead,
              {
                color: t.color.brand.base,
                fontWeight: t.fontWeight.semibold,
                marginLeft: t.space[2],
              },
            ]}
          >
            {form.income.length === 0 ? 'Add your first income' : 'Add another'}
          </Text>
        </Pressable>
      </View>

      {/* Running total */}
      {form.income.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: t.space[4],
            paddingTop: t.space[5],
          }}
        >
          <Text
            allowFontScaling
            maxFontSizeMultiplier={t.a11y.maxFontScale}
            style={[
              t.type.caption2,
              { color: t.color.text.secondary, textTransform: 'uppercase' },
            ]}
          >
            Total income
          </Text>
          <AmountDisplay value={total} symbol={symbol} size="lg" align="right" />
        </View>
      ) : null}
    </ModalStackShell>
  );
}
