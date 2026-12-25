// Made by Farbod Yekta.
import React, { useState } from "react";
import { SafeAreaView, ScrollView, View, Text, TextInput, Pressable, Share, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { ROLES, HARMONIES, generate, pairs, simulate, confusions, readableOn, parseHex, suggest, exportTokens } from "./src/core";
import data from "./data/palettes.json";
import vision from "./data/vision.json";

const fromList = (p) => Object.fromEntries(ROLES.map((r, i) => [r, p.colors[i]]));
const title = (t) => t[0].toUpperCase() + t.slice(1);

function Button({ label, onPress, solid, color }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, solid && s.solid, color && { borderColor: color }]}>
      <Text style={[s.buttonText, solid && { color: "#fff" }, color && { color }]}>{label}</Text>
    </Pressable>
  );
}

function Strip({ role, value, locked, onLock, onChange }) {
  const [draft, setDraft] = useState(null);
  const on = readableOn(value);
  const commit = () => { const v = parseHex(draft ?? ""); if (v) onChange(v); setDraft(null); };
  return (
    <View style={[s.strip, { backgroundColor: value }]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.role, { color: on }]}>{title(role)}</Text>
        <TextInput accessibilityLabel={title(role) + " hex color"} style={[s.hex, { color: on, borderColor: on }]} autoCapitalize="none" autoCorrect={false} maxLength={7} value={draft ?? value} onChangeText={setDraft} onBlur={commit} onSubmitEditing={commit} />
      </View>
      <Button label={locked ? "Locked" : "Lock"} onPress={onLock} color={on} />
    </View>
  );
}

export default function App() {
  const [palette, setPalette] = useState(fromList(data.palettes[0]));
  const [locked, setLocked] = useState([]);
  const [harmony, setHarmony] = useState("split");
  const shuffle = (h = harmony) => setPalette((p) => generate({ harmony: h, locked: Object.fromEntries(locked.map((r) => [r, p[r]])) }));
  const checks = pairs(palette);
  const failing = checks.filter((c) => !c.pass).length;
  const fix = (c) => {
    const move = ["ink", "paper"].includes(c.role) ? c.on : c.role;
    const next = suggest(palette[move], move === c.role ? c.bg : c.fg, c.need);
    if (next) setPalette({ ...palette, [move]: next });
  };

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: 28, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Text style={[s.h1, s.pad]}>Palette A11y Lab</Text>
        {ROLES.map((r) => (
          <Strip key={r} role={r} value={palette[r]} locked={locked.includes(r)} onChange={(v) => setPalette({ ...palette, [r]: v })} onLock={() => setLocked(locked.includes(r) ? locked.filter((x) => x !== r) : [...locked, r])} />
        ))}
        <View style={s.pad}>
          <View style={s.wrap}>
            <Button label="Shuffle" solid onPress={() => shuffle()} />
            {Object.entries(HARMONIES).map(([k, label]) => <Button key={k} label={label} solid={k === harmony} onPress={() => { setHarmony(k); shuffle(k); }} />)}
          </View>
          <Text style={s.h2}>Start from</Text>
          <View style={s.wrap}>{data.palettes.map((p) => <Button key={p.id} label={p.name} onPress={() => setPalette(fromList(p))} />)}</View>

          <Text style={s.h2}>Contrast</Text>
          <Text style={[s.body, { color: failing ? "#b00020" : "#0a6b3d" }]}>{failing ? failing + " of " + checks.length + " pairings fail AA" : "All " + checks.length + " pairings pass AA"}</Text>
          {checks.map((c) => (
            <View key={c.name} style={s.check}>
              <View style={[s.sample, { backgroundColor: c.bg }]}><Text style={{ color: c.fg, fontSize: 18, fontWeight: "700" }}>Aa</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[s.body, { fontWeight: "700" }]}>{c.name}</Text>
                <Text style={s.body}>{c.shown}:1, {c.pass ? (c.aaa ? "passes AAA" : c.need === 3 ? "passes 3:1" : "passes AA") : "fails"}</Text>
              </View>
              {!c.pass && <Button label="Fix" onPress={() => fix(c)} />}
            </View>
          ))}

          <Text style={s.h2}>Color vision</Text>
          {vision.types.map((t) => {
            const mix = confusions(palette, t.matrix);
            return (
              <View key={t.id} style={{ marginBottom: 18 }}>
                <Text style={[s.body, { fontWeight: "700" }]}>{t.label}</Text>
                <View style={s.chips}>{ROLES.map((r) => <View key={r} style={{ flex: 1, backgroundColor: simulate(palette[r], t.matrix) }} />)}</View>
                <Text style={s.body}>{mix.length ? mix.map((m) => title(m.a) + " and " + m.b + " look alike.").join(" ") : "Primary, secondary and accent stay distinct."}</Text>
              </View>
            );
          })}

          <Text style={s.h2}>Export</Text>
          <View style={s.wrap}>
            <Button label="Share CSS variables" onPress={() => Share.share({ message: exportTokens(palette, "css") }).catch(() => {})} />
            <Button label="Share JSON tokens" onPress={() => Share.share({ message: exportTokens(palette, "json") }).catch(() => {})} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  pad: { paddingHorizontal: 16 },
  h1: { fontSize: 26, fontWeight: "800", marginBottom: 14, color: "#111" },
  h2: { fontSize: 22, fontWeight: "800", marginTop: 28, marginBottom: 10, color: "#111" },
  body: { fontSize: 16, lineHeight: 22, color: "#111" },
  strip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  role: { fontSize: 16, fontWeight: "700" },
  hex: { fontSize: 22, fontFamily: "monospace", width: 130, paddingVertical: 4, borderBottomWidth: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  button: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderWidth: 1, borderColor: "#111" },
  solid: { backgroundColor: "#111" },
  buttonText: { fontSize: 15, fontWeight: "600", color: "#111" },
  check: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: "#d8d8d8" },
  sample: { width: 64, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#d8d8d8" },
  chips: { flexDirection: "row", height: 56, marginVertical: 8, borderWidth: 1, borderColor: "#d8d8d8" },
});
