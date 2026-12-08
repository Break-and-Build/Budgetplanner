/**
 * SetupRitual Step 2 — Priorities.
 *
 * "What are your fixed costs?"  →  rent, utilities, subscriptions, etc.
 *
 * Same shape as Income, with an "I have none" tertiary action that skips
 * straight to Savings. Priorities can be empty and the flow proceeds.
 *
 * Row treatment (v1.2.2+): stacked card with chrome-free fields — borderless
 * name input, hero-sized amount, subtle divider. Matches IncomeStep.
 */

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Plus, X } from 'lucide-react-native';
import type { PriorityExpense } from '@budgetplanner/core';

import { useTokens } from '../../theme/ThemeProvider';
import { ModalStackShell } from '../../components/ModalStackShell';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AmountDisplay } from '../../components/AmountDisplay';
import { useBudget } from '../../state/BudgetContext';
import { StepHeader } from './StepHeader';
import { newId, type StepProps } from './types';

export function PrioritiesStep({ step, totalSteps, mode = 'create', form, setForm, onNext, onBack }: StepProps) {
  const t = useTokens();
  const { symbol } = useBudget();

  const total = useMemo(
    () => form.priorities.reduce((s, p) => s + (p.amount || 0), 0),
    [form.priorities],
  );

  // Blank rows (no name AND no amount) are ignored so a phantom ₦0 row can't
  // block Continue. Priorities can legitimately be empty (skip), so there's
  // no minimum — just no half-filled rows. Blanks are stripped at save time.
  const nonEmpty = form.priorities.filter((p) => p.name.trim() || p.amount > 0);
  const valid = nonEmpty.every((p) => p.name.trim() && p.amount > 0);
  const hasNone = nonEmpty.length === 0;

  const addRow = () =>
    setForm((f) => ({
      ...f,
      priorities: [
        ...f.priorities,
        { id: newId('p'), name: '', amount: 0, isFixed: true },
      ],
    }));

  const updateRow = (id: string, patch: Partial<PriorityExpense>) =>
    setForm((f) => ({
      ...f,
      priorities: f.priorities.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

  const removeRow = (id: string) =>
    setForm((f) => ({ ...f, priorities: f.priorities.filter((p) => p.id !== id) }));

  return (
    <ModalStackShell
      step={step}
      totalSteps={totalSteps}
      primaryAction={{
        label: mode === 'edit' ? 'Save' : 'Continue',
        onPress: onNext,
        disabled: !valid,
      }}
      secondaryAction={{ label: mode === 'edit' ? 'Cancel' : 'Back', onPress: onBack }}
      tertiaryAction={
        mode !== 'edit' && hasNone ? { label: 'I have none', onPress: onNext } : undefined
      }
    >
      <StepHeader
        step={step}
        totalSteps={totalSteps}
        stepName="Priorities"
        question="What bills do you have to pay?"
        mode={mode}
      />

      {/* Stacked cards — chrome-free fields, hero amount, subtle divider. */}
      <View style={{ paddingHorizontal: t.space[4], gap: t.space[3] }}>
        {form.priorities.map((row) => {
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
                  placeholder="Rent, internet…"
                  placeholderTextColor={t.color.text.tertiary}
                  allowFontScaling
                  maxFontSizeMultiplier={t.a11y.maxFontScale}
                  accessibilityLabel="Priority name"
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
                  accessibilityLabel={`Remove ${row.name || 'priority'}`}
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
                accessibilityLabel={`Amount for ${row.name || 'priority'}`}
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

        <Pressable
          onPress={addRow}
          accessibilityRole="button"
          accessibilityLabel="Add a priority"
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
            {form.priorities.length === 0 ? 'Add your first priority' : 'Add another'}
          </Text>
        </Pressable>
      </View>

      {form.priorities.length > 0 ? (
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
            Total priorities
          </Text>
          <AmountDisplay value={total} symbol={symbol} size="lg" align="right" />
        </View>
      ) : null}
    </ModalStackShell>
  );
}
