/**
 * MonthClose step 2 — Review and roll forward.
 *
 * The user confirms the plan that carries into the next month, section by
 * section. Three cards (Priorities · Savings · Categories) show what will be
 * carried. "Start [NextMonth]" is a confirmation: by tapping it the user is
 * saying "this plan is still right for the coming month" — which is why
 * `closeMonth` clears the needsReview flag that `rollForward` sets. A user
 * who wants to edit before confirming leaves the ritual (any header dismiss
 * works), edits via Home → Adjust plan, and re-opens the ritual.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import {
  calcSavingsEntryAmount,
  calcSavingsTotal,
  calcTotalIncome,
  calcTotalPriorities,
} from '@budgetplanner/core';
import type { BudgetPlan } from '@budgetplanner/core';

import { useTokens } from '../../theme/ThemeProvider';
import { ModalStackShell } from '../../components/ModalStackShell';
import { AmountDisplay } from '../../components/AmountDisplay';
import { CategoryIcon } from '../../components/CategoryIcon';

export type RollForwardEditSection = 'income' | 'priorities' | 'savings' | 'buckets';

interface Props {
  plan: BudgetPlan;
  symbol: string;
  nextMonthLabel: string;
  onBack: () => void;
  onFinish: () => void;
  /**
   * Tapping a section card jumps to the matching AdjustPlan editor. The
   * ritual stays on the stack — the user saves in AdjustPlan, pops back,
   * and sees the fresh totals in this screen before tapping Start.
   */
  onEditSection: (section: RollForwardEditSection) => void;
}

export function MonthCloseRollForwardScreen({
  plan,
  symbol,
  nextMonthLabel,
  onBack,
  onFinish,
  onEditSection,
}: Props) {
  const t = useTokens();

  const totalIncome = calcTotalIncome(plan.income);
  const totalPriorities = calcTotalPriorities(plan.priorities);
  const totalSavings = calcSavingsTotal(plan.savings, totalIncome - totalPriorities);

  return (
    <ModalStackShell
      step={2}
      totalSteps={2}
      primaryAction={{ label: `Start ${nextMonthLabel}`, onPress: onFinish }}
      secondaryAction={{ label: 'Back', onPress: onBack }}
    >
      {/* Hero */}
      <View
        style={{
          paddingHorizontal: t.space[4],
          paddingTop: t.space[2],
          paddingBottom: t.space[6],
        }}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={t.a11y.maxFontScale}
          style={[
            t.type.caption2,
            {
              color: t.color.text.secondary,
              textTransform: 'uppercase',
              marginBottom: t.space[2],
            },
          ]}
        >
          Review your plan
        </Text>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={t.a11y.maxFontScale}
          accessibilityRole="header"
          style={[t.type.title1, { color: t.color.text.primary }]}
        >
          Still right for {nextMonthLabel}?
        </Text>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={t.a11y.maxFontScale}
          style={[
            t.type.callout,
            { color: t.color.text.secondary, marginTop: t.space[1] },
          ]}
        >
          Last month's plan carries over. Tap any section to edit.
        </Text>
      </View>

      {/* Income card — added so the review covers everything the body says
          carries over (the earlier read-only screen left income out). */}
      <Card
        title="Income"
        totalLabel="Total"
        totalValue={totalIncome}
        symbol={symbol}
        onPress={() => onEditSection('income')}
      >
        {plan.income.length === 0 ? (
          <Empty>No income sources.</Empty>
        ) : (
          plan.income.map((i, idx) => (
            <Row
              key={i.id}
              label={i.name}
              value={i.amount}
              symbol={symbol}
              divider={idx < plan.income.length - 1}
            />
          ))
        )}
      </Card>

      {/* Priorities card */}
      <Card
        title="Priorities"
        totalLabel="Total"
        totalValue={totalPriorities}
        symbol={symbol}
        onPress={() => onEditSection('priorities')}
      >
        {plan.priorities.length === 0 ? (
          <Empty>No priorities.</Empty>
        ) : (
          plan.priorities.map((p, idx) => (
            <Row
              key={p.id}
              label={p.name}
              value={p.amount}
              symbol={symbol}
              divider={idx < plan.priorities.length - 1}
            />
          ))
        )}
      </Card>

      {/* Savings card */}
      <Card
        title="Savings"
        totalLabel="Total"
        totalValue={totalSavings}
        symbol={symbol}
        onPress={() => onEditSection('savings')}
      >
        {!plan.savings.enabled || plan.savings.entries.length === 0 ? (
          <Empty>No savings entries.</Empty>
        ) : (
          plan.savings.entries.map((s, idx) => {
            const computed = calcSavingsEntryAmount(s, totalIncome - totalPriorities);
            return (
              <Row
                key={s.id}
                label={s.name}
                sublabel={
                  s.type === 'percentage' ? `${s.value}% of remainder` : undefined
                }
                value={computed}
                symbol={symbol}
                divider={idx < plan.savings.entries.length - 1}
              />
            );
          })
        )}
      </Card>

      {/* Buckets card */}
      <Card title="Categories" onPress={() => onEditSection('buckets')}>
        {plan.categories.map((c, idx) => (
          <View
            key={c.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: t.space[4],
              paddingVertical: t.space[3],
              borderBottomWidth:
                idx < plan.categories.length - 1 ? StyleSheet.hairlineWidth : 0,
              borderBottomColor: t.color.border.hairline,
            }}
          >
            <CategoryIcon
              color={c.color}
              emoji={c.emoji}
              size={c.emoji ? 24 : 8}
              style={{ marginRight: t.space[3] }}
            />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={t.a11y.maxFontScale}
              numberOfLines={1}
              style={[t.type.body, { color: t.color.text.primary, flex: 1 }]}
            >
              {c.name || 'Untitled'}
            </Text>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={t.a11y.maxFontScale}
              style={[
                t.type.headline,
                {
                  color: t.color.text.primary,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            >
              {c.percent}%
            </Text>
          </View>
        ))}
      </Card>

      <Text
        allowFontScaling
        maxFontSizeMultiplier={t.a11y.maxFontScale}
        style={[
          t.type.footnote,
          {
            color: t.color.text.tertiary,
            textAlign: 'center',
            paddingHorizontal: t.space[5],
            paddingTop: t.space[6],
          },
        ]}
      >
        Changes you make here save to this month before it rolls forward.
      </Text>
    </ModalStackShell>
  );
}

// ─── Card primitives ─────────────────────────────────────────────────────────

function Card({
  title,
  totalLabel,
  totalValue,
  symbol,
  onPress,
  children,
}: {
  title: string;
  totalLabel?: string;
  totalValue?: number;
  symbol?: string;
  /** Tap target — opens the matching section editor. */
  onPress?: () => void;
  children: React.ReactNode;
}) {
  const t = useTokens();
  const Container = onPress ? Pressable : View;
  return (
    <Container
      {...(onPress
        ? {
            onPress,
            accessibilityRole: 'button' as const,
            accessibilityLabel: `Edit ${title.toLowerCase()}`,
            style: ({ pressed }: { pressed: boolean }) => ({
              marginHorizontal: t.space[4],
              marginBottom: t.space[4],
              backgroundColor: pressed ? t.color.bg.sunken : t.color.bg.elevated,
              borderRadius: t.radii.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: t.color.border.card,
              overflow: 'hidden' as const,
            }),
          }
        : {
            style: {
              marginHorizontal: t.space[4],
              marginBottom: t.space[4],
              backgroundColor: t.color.bg.elevated,
              borderRadius: t.radii.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: t.color.border.card,
              overflow: 'hidden' as const,
            },
          })}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: t.space[4],
          paddingTop: t.space[3],
          paddingBottom: t.space[2],
          gap: t.space[2],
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
          {title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2] }}>
          {totalLabel && totalValue !== undefined && symbol ? (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: t.space[2] }}>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={t.a11y.maxFontScale}
                style={[t.type.caption1, { color: t.color.text.tertiary }]}
              >
                {totalLabel}
              </Text>
              <AmountDisplay value={totalValue} symbol={symbol} size="md" />
            </View>
          ) : null}
          {onPress ? (
            <ChevronRight
              size={16}
              color={t.color.text.tertiary}
              strokeWidth={2}
            />
          ) : null}
        </View>
      </View>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: t.color.border.hairline,
        }}
      />
      {children}
    </Container>
  );
}

function Row({
  label,
  sublabel,
  value,
  symbol,
  divider,
}: {
  label: string;
  sublabel?: string;
  value: number;
  symbol: string;
  divider: boolean;
}) {
  const t = useTokens();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: t.space[4],
        paddingVertical: t.space[3],
        borderBottomWidth: divider ? StyleSheet.hairlineWidth : 0,
        borderBottomColor: t.color.border.hairline,
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={t.a11y.maxFontScale}
          style={[t.type.body, { color: t.color.text.primary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {sublabel ? (
          <Text
            allowFontScaling
            maxFontSizeMultiplier={t.a11y.maxFontScale}
            style={[
              t.type.footnote,
              { color: t.color.text.secondary, marginTop: 2 },
            ]}
          >
            {sublabel}
          </Text>
        ) : null}
      </View>
      <AmountDisplay value={value} symbol={symbol} size="md" align="right" />
    </View>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return (
    <View style={{ paddingHorizontal: t.space[4], paddingVertical: t.space[4] }}>
      <Text
        allowFontScaling
        maxFontSizeMultiplier={t.a11y.maxFontScale}
        style={[t.type.footnote, { color: t.color.text.tertiary }]}
      >
        {children}
      </Text>
    </View>
  );
}
