/**
 * CategoryEditor — the shared editor for a plan's percentage-based categories.
 *
 * Used by the SetupRitual "Categories" step and the standalone Manage
 * Categories screen. Handles: rename, recolour (palette strip), edit percent,
 * add (up to MAX_CATEGORIES), delete (down to MIN_CATEGORIES), a live Total
 * with balance state, an "even out" auto-balance action, and — when a
 * `safeToSpend` is supplied — a live preview of the resulting amounts.
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Plus, Scale, Smile, Trash2 } from 'lucide-react-native';
import type { CategoryDef } from '@budgetplanner/core';
import {
  CATEGORY_EMOJIS,
  CATEGORY_PALETTE,
  MAX_CATEGORIES,
  MIN_CATEGORIES,
  newCategoryId,
  nextPaletteColor,
  normalizeCategoryPercents,
  totalPercent,
} from '@budgetplanner/core';

import { useIsDark, useTokens } from '../theme/ThemeProvider';
import { categoryTint } from '../theme/categoryColor';
import { Input } from './ui/Input';
import { AmountDisplay } from './AmountDisplay';

interface CategoryEditorProps {
  categories: CategoryDef[];
  onChange: (next: CategoryDef[]) => void;
  symbol: string;
  /** When provided (> 0), shows a live preview of amounts per category. */
  safeToSpend?: number;
}

export function CategoryEditor({ categories, onChange, symbol, safeToSpend = 0 }: CategoryEditorProps) {
  const t = useTokens();
  const isDark = useIsDark();
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);
  const [emojiPickerFor, setEmojiPickerFor] = useState<string | null>(null);

  const total = totalPercent(categories);
  const balanced = total === 100;

  const setName = (id: string, name: string) =>
    onChange(categories.map((c) => (c.id === id ? { ...c, name } : c)));

  const setPercent = (id: string, raw: string) => {
    const next = Math.max(0, Math.min(100, Math.floor(Number(raw) || 0)));
    onChange(categories.map((c) => (c.id === id ? { ...c, percent: next } : c)));
  };

  const setColor = (id: string, color: string) => {
    onChange(categories.map((c) => (c.id === id ? { ...c, color } : c)));
    setColorPickerFor(null);
  };

  const setEmoji = (id: string, emoji: string | undefined) => {
    // `emoji: undefined` is dropped on JSON persistence — same effect as
    // omitting the field, without the destructuring gymnastics.
    onChange(categories.map((c) => (c.id === id ? { ...c, emoji } : c)));
    setEmojiPickerFor(null);
  };

  const add = () => {
    if (categories.length >= MAX_CATEGORIES) return;
    onChange([
      ...categories,
      { id: newCategoryId(), name: '', color: nextPaletteColor(categories), percent: 0 },
    ]);
  };

  const remove = (id: string) => {
    if (categories.length <= MIN_CATEGORIES) return;
    onChange(normalizeCategoryPercents(categories.filter((c) => c.id !== id)));
  };

  const evenOut = () => onChange(normalizeCategoryPercents(categories));

  return (
    <View>
      {/* Editable rows — stacked cards, one per category. The name takes the
          top row (room to breathe), and share lives on its own labelled row
          below so the percent reads clearly as a share of the whole. */}
      <View style={{ gap: t.space[3] }}>
        {categories.map((c) => (
          <View
            key={c.id}
            style={{
              backgroundColor: t.color.bg.elevated,
              borderRadius: t.radii.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: t.color.border.card,
              overflow: 'hidden',
            }}
          >
            {/* Row 1 — swatch • emoji trigger • name • delete */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.space[3],
                paddingHorizontal: t.space[4],
                paddingTop: t.space[3],
                paddingBottom: t.space[2],
              }}
            >
              <Pressable
                onPress={() => {
                  setEmojiPickerFor(null);
                  setColorPickerFor(colorPickerFor === c.id ? null : c.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Change colour for ${c.name || 'category'}`}
                hitSlop={8}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: c.emoji ? 'transparent' : c.color,
                  borderWidth: 2,
                  borderColor:
                    colorPickerFor === c.id ? t.color.text.primary : c.emoji ? c.color : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {c.emoji ? (
                  <Text allowFontScaling={false} style={{ fontSize: 18, lineHeight: 28 }}>
                    {c.emoji}
                  </Text>
                ) : null}
              </Pressable>
              <Pressable
                onPress={() => {
                  setColorPickerFor(null);
                  setEmojiPickerFor(emojiPickerFor === c.id ? null : c.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  c.emoji ? `Change emoji for ${c.name || 'category'}` : `Add emoji to ${c.name || 'category'}`
                }
                hitSlop={8}
                style={({ pressed }) => ({
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.5 : 1,
                  backgroundColor:
                    emojiPickerFor === c.id ? t.color.brand.tint : 'transparent',
                })}
              >
                <Smile
                  size={18}
                  color={c.emoji ? t.color.text.tertiary : t.color.text.secondary}
                  strokeWidth={1.75}
                />
              </Pressable>
              <TextInput
                value={c.name}
                onChangeText={(v) => setName(c.id, v)}
                placeholder="Category name"
                placeholderTextColor={t.color.text.tertiary}
                allowFontScaling
                maxFontSizeMultiplier={t.a11y.maxFontScale}
                accessibilityLabel="Category name"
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
                onPress={() => remove(c.id)}
                disabled={categories.length <= MIN_CATEGORIES}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${c.name || 'category'}`}
                hitSlop={8}
                style={({ pressed }) => ({
                  opacity: categories.length <= MIN_CATEGORIES ? 0.25 : pressed ? 0.5 : 1,
                  padding: t.space[1],
                })}
              >
                <Trash2 size={18} color={t.color.text.tertiary} strokeWidth={1.75} />
              </Pressable>
            </View>

            {/* Row 2 — share label + percent input, on its own line */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: t.space[4],
                paddingBottom: t.space[3],
                gap: t.space[3],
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
                Share of safe-to-spend
              </Text>
              <View style={{ width: 96 }}>
                <Input
                  value={String(c.percent)}
                  onChangeText={(v) => setPercent(c.id, v)}
                  placeholder="0"
                  keyboardType="numeric"
                  trailing={<Text style={[t.type.body, { color: t.color.text.secondary }]}>%</Text>}
                  accessibilityLabel={`${c.name || 'Category'} percentage`}
                />
              </View>
            </View>

            {/* Palette strip for this row */}
            {colorPickerFor === c.id ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: t.space[3],
                  paddingHorizontal: t.space[4],
                  paddingBottom: t.space[3],
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.color.border.hairline,
                  paddingTop: t.space[3],
                }}
              >
                {CATEGORY_PALETTE.map((hex) => (
                  <Pressable
                    key={hex}
                    onPress={() => setColor(c.id, hex)}
                    accessibilityRole="button"
                    accessibilityLabel={`Use colour ${hex}`}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: hex,
                      borderWidth: 3,
                      borderColor: c.color === hex ? t.color.text.primary : 'transparent',
                    }}
                  />
                ))}
              </View>
            ) : null}

            {/* Emoji strip — curated grid plus a "None" chip to clear. */}
            {emojiPickerFor === c.id ? (
              <View
                style={{
                  paddingHorizontal: t.space[4],
                  paddingBottom: t.space[3],
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.color.border.hairline,
                  paddingTop: t.space[3],
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: t.space[2],
                  }}
                >
                  <Pressable
                    onPress={() => setEmoji(c.id, undefined)}
                    accessibilityRole="button"
                    accessibilityLabel="Remove emoji"
                    style={({ pressed }) => ({
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: t.color.border.divider,
                      backgroundColor: !c.emoji ? t.color.brand.tint : 'transparent',
                      opacity: pressed ? 0.5 : 1,
                    })}
                  >
                    <Text style={[t.type.caption2, { color: t.color.text.secondary }]}>
                      None
                    </Text>
                  </Pressable>
                  {CATEGORY_EMOJIS.map((em) => (
                    <Pressable
                      key={em}
                      onPress={() => setEmoji(c.id, em)}
                      accessibilityRole="button"
                      accessibilityLabel={`Use emoji ${em}`}
                      style={({ pressed }) => ({
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor:
                          c.emoji === em ? t.color.brand.tint : 'transparent',
                        opacity: pressed ? 0.5 : 1,
                      })}
                    >
                      <Text allowFontScaling={false} style={{ fontSize: 22, lineHeight: 28 }}>
                        {em}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {/* Add + even-out + total */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: t.space[3],
          paddingHorizontal: t.space[1],
        }}
      >
        <View style={{ flexDirection: 'row', gap: t.space[4] }}>
          <Pressable
            onPress={add}
            disabled={categories.length >= MAX_CATEGORIES}
            accessibilityRole="button"
            accessibilityLabel="Add category"
            hitSlop={8}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              opacity: categories.length >= MAX_CATEGORIES ? 0.3 : pressed ? 0.5 : 1,
            })}
          >
            <Plus size={16} color={t.color.brand.base} strokeWidth={2} />
            <Text
              style={[
                t.type.footnote,
                { color: t.color.brand.base, fontWeight: t.fontWeight.medium, marginLeft: 4 },
              ]}
            >
              Add
            </Text>
          </Pressable>
          <Pressable
            onPress={evenOut}
            accessibilityRole="button"
            accessibilityLabel="Even out to 100 percent"
            hitSlop={8}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <Scale size={15} color={t.color.text.secondary} strokeWidth={1.75} />
            <Text
              style={[
                t.type.footnote,
                { color: t.color.text.secondary, fontWeight: t.fontWeight.medium, marginLeft: 4 },
              ]}
            >
              Balance
            </Text>
          </Pressable>
        </View>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={t.a11y.maxFontScale}
          style={[
            t.type.headline,
            {
              color: balanced ? t.color.text.primary : t.color.status.overBudget,
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {total}%
        </Text>
      </View>

      {/* Live preview */}
      {safeToSpend > 0 ? (
        <View style={{ paddingTop: t.space[6] }}>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={t.a11y.maxFontScale}
            style={[
              t.type.caption2,
              { color: t.color.text.secondary, textTransform: 'uppercase', marginBottom: t.space[3] },
            ]}
          >
            Preview against your safe-to-spend
          </Text>
          {categories.map((c) => {
            const amount = Math.round(safeToSpend * ((c.percent || 0) / 100));
            return (
              <View
                key={c.id}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: t.space[1] }}
              >
                <Text
                  numberOfLines={1}
                  style={[t.type.footnote, { color: t.color.text.secondary, width: 90 }]}
                >
                  {c.name || 'Untitled'}
                </Text>
                <View
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: categoryTint(c.color, isDark),
                    marginHorizontal: t.space[3],
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.min(100, c.percent || 0)}%`,
                      backgroundColor: c.color,
                    }}
                  />
                </View>
                <View style={{ minWidth: 80, alignItems: 'flex-end' }}>
                  <AmountDisplay value={amount} symbol={symbol} size="md" align="right" />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
