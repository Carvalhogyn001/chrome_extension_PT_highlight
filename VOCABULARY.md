# Vocabulary Blueprint

This document describes how we will build the shared vocabulary that feeds PT Word Highlighter. The goal is to keep a curated list of Portuguese words that can be expanded without editing code and that ships with metadata for colors, severity, and variants.

## Goals
1. Provide a curated, normalized list for each category so the regex builder can focus on stable inputs.
2. Capture metadata (severity, color, description) so the UI can surface why a word was highlighted.
3. Make it possible to merge shared vocabulary with user-provided words via import/export scripts.

## Schema and storage layout
- `name`: machine-friendly category key (used by storage + regex builder).
- `displayName`: human text shown in the popup.
- `description`: what this category covers and when to show it to the user.
- `color`: hex code used for the highlight class (default styles live in a shared stylesheet).
- `severity`: optional tag (`low`, `medium`, `high`) that powers badges or severity filters.
- `words`: normalized array of lowercase strings (trimmed, diacritics preserved so accented variants can be matched).
- `variants`: optional map of normalized -> alternate strings (e.g., "sexo" -> ["sex", "sex0"]) if we want to support leetspeak.

Suggested storage layout:
- `vocabulary/base.json`: contains the global set of categories with metadata.
- `vocabulary/categories/<category>.json`: splits words by category for easy editing.
- `scripts/mergeVocabulary.js`: (future) node script that merges base + category files into a single runtime file.

Example entry
```json
{
  "name": "sexual",
  "displayName": "Sexual Content",
  "description": "Explicit sexual terms and body parts.",
  "color": "#ffeb3b",
  "severity": "high",
  "words": ["sexo", "pornografia"],
  "variants": {
    "sexo": ["sex", "sex0"],
    "pornografia": ["porno", "porn" ]
  }
}
```
## 1. Violence & Danger

### Death & Near Death

-   morrer
-   morre
-   morri
-   morrerá
-   morte
-   morto
-   falecer
-   faleceu
-   falecendo
-   falecerá
-   assassinar
-   assassina
-   assassinei
-   assassinará
-   execução
-   executar
-   executa
-   executei
-   executará
-   cadáver
-   defunto
-   óbito

### Injury / Illness

-   ferir
-   fere
-   feriu
-   ferirá
-   ferimento
-   machucar
-   machuca
-   machuquei
-   machucará
-   lesão
-   lesionado
-   doente
-   doença
-   enfermo
-   contusão
-   contundir
-   contunde
-   contundi
-   contudirá

### Major Gore & Fluids

-   sangue
-   sangrando
-   sangrou
-   sangrará
-   mutilação
-   mutilar
-   mutila
-   mutilei
-   mutilará
-   vísceras
-   órgãos expostos
-   entranhas
-   desmembrado

### Minor Gore & Fluids

-   hematoma
-   arranhão
-   corte
-   cortando
-   cortou
-   cortará
-   escoriação
-   ferida leve

### Weapons

-   arma
-   armas
-   armado
-   desarmado
-   pistola
-   revólver
-   fuzil
-   AK-47
-   shotgun
-   metralhadora
-   glock
-   munição
-   bala
-   rajada
-   facão
-   faca
-   navalha
-   lança

### Military Conflict

-   guerra
-   guerras
-   conflito
-   conflitos
-   bombardeio
-   bomba
-   ataque aéreo
-   tropas
-   invasão
-   invasões
-   frente de batalha
-   trincheira

### Terrorism

-   terrorismo
-   terrorista
-   extremista
-   radicalização
-   ataque terrorista
-   explosivo
-   atentado
-   célula terrorista

### Missing Persons

-   desaparecido
-   desaparecida
-   sumiu
-   sumirá
-   desparecer
-   sequestro
-   raptado
-   sequestrado
-   rapto

### Crime

-   crime
-   crimes
-   criminoso
-   criminosos
-   assalto
-   assaltar
-   assalta
-   assaltei
-   assaltará
-   roubo
-   roubar
-   roubou
-   roubará
-   golpe
-   estelionato
-   contrabando
-   tráfico
-   traficar
-   traficando
-   traficou

------------------------------------------------------------------------

## 2. Social / Political

### Political Affiliation

-   petista
-   bolsonarista
-   comunista
-   socialista
-   fascista
-   nazista
-   extremista político
-   partidário
-   oposição
-   militante

### Rights Issues

-   discriminação
-   racismo
-   racista
-   xenofobia
-   xenófobo
-   homofobia
-   homofóbico
-   transofobia
-   transfóbico
-   violação de direitos
-   opressão

------------------------------------------------------------------------

## 3. Substances

### Alcohol

-   álcool
-   alcoolismo
-   alcoólatra
-   embriagado
-   bebedeira
-   bebida alcoólica
-   bêbado
-   embriagar
-   embriaga
-   embriagou

### Pharmaceuticals

-   remédio controlado
-   medicamento
-   opioide
-   sedativo
-   calmante
-   ansiolítico
-   tarja preta
-   overdose medicamentosa

### Drugs & Nicotine

-   maconha
-   baseadinho
-   beck
-   ganja
-   erva
-   cocaína
-   pó
-   carreirinha
-   crack
-   pedra
-   haxixe
-   heroína
-   metanfetamina
-   cristal
-   loló
-   lança-perfume
-   cigarro
-   nicotina
-   vaporizador
-   vape

------------------------------------------------------------------------

## 4. Sexual Content

### Sexual & Nudity

-   sexo
-   sexual
-   sexualmente
-   nudez
-   nu
-   nua
-   pelado
-   pelada
-   pornô
-   porno
-   pornografia
-   pornográfico
-   pênis
-   pau
-   rola
-   buceta
-   cu
-   vagina
-   peitos
-   seios
-   tesão
-   safado
-   safada
-   masturbação
-   masturbar
-   masturbou
-   masturbará
-   penetração
-   penetrar
-   penetra
-   penetrou
-   orgasmo
-   gozar
-   goza
-   gozou
-   boquete
-   chupada
-   foder
-   fode
-   fodeu
-   foderá

------------------------------------------------------------------------

## 5. Language

### Obscenity & Profanity

-   caralho
-   porra
-   puta
-   putaria
-   foda-se
-   fodido
-   merda
-   bosta
-   cacete
-   treta
-   babaca
-   desgraça
-   desgraçado
-   pau no cu
-   arrombado
-   vai tomar no cu

------------------------------------------------------------------------

## 6. Emotional Harm

### Emotional Distress

-   depressão
-   deprimido
-   deprimida
-   ansiedade
-   ansioso
-   ansiosa
-   pânico
-   desesperado
-   desesperada
-   sofrimento
-   trauma
-   traumatizado
-   triste
-   tristeza
-   sem esperança
-   desgosto

------------------------------------------------------------------------

## 7. Property

### Major Property Damage

-   incêndio
-   queimar
-   queimado
-   queimará
-   explosão
-   explodir
-   explodiu
-   explodirá
-   destruição
-   destruir
-   destruiu
-   destruirá
-   desabamento
-   saqueamento

## Notes for implementation
1. Always normalize the word lists before building regex (trim, toLowerCase, remove duplicate whitespace).
2. Keep the vocabulary files versioned so we can reference a changelog when new words arrive.
3. Provide import/export helpers that convert this markdown list into JSON for the runtime loader (automation script lives under `/scripts`).
4. Consider adding tags to words ("gendered", "intensity:high") once the UI needs finer filtering.
