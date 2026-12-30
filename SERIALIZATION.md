# Documentation des codes de casse-tête

## Objectif

Un code de casse-tête est une courte chaîne à copier-coller qui recrée la même partie chez un autre joueur : solution, cartes, règles de succès et niveau de difficulté. La décision et les options écartées sont dans [l'ADR-001](docs/adr/0001-versioned-share-codes.md). L'implémentation est dans `src/lib/shareCode.ts`.

## Format v2 (actuel)

| Champ | Bits |
|---|---|
| Marqueur de version (`7`) | 3 |
| Difficulté (`0` facile, `1` moyen, `2` difficile, `3` expert) | 2 |
| Nombre de cartes moins 4 (4 à 8 cartes) | 3 |
| Solution : Saphir, Topaze, Améthyste (chiffre moins 1) | 3 × 3 |
| Cartes : numéro permanent (7 bits) + règle de succès (`0` = A, `1` = B) | 8 par carte |
| Somme de contrôle CRC-7 (polynôme `x^7 + x^3 + 1`) de tous les bits précédents | 7 |

Le total remplit toujours des octets entiers : nombre de cartes + 3, soit 10 à 15 caractères.

Les octets passent ensuite par un XOR avec la clé « BTMG » (`0x42 0x54 0x4D 0x47`), puis sont convertis en Base64 URL-safe : `+` devient `-`, `/` devient `_` et les `=` finaux sont retirés.

## Format v1 (lecture seule)

Les anciens codes restent acceptés. Ils commencent directement par le nombre de cartes moins 4 (valeurs 0 à 4, donc jamais 7), suivi de la solution, des cartes et de 4 bits à zéro. L'obfuscation et le Base64 sont identiques.

Un code v1 ne contient pas la difficulté. La partie utilise donc les limites du niveau expert, et le niveau affiché est estimé à partir du score.

## Numéros de cartes

Le numéro d'une carte est sa position dans `ShareCodeCardIds`. Cette liste est indépendante de l'ordre de `AllPossibleCards`.

- Ajoutez toujours une nouvelle carte **à la fin** de la liste.
- Ne déplacez, ne supprimez et ne réutilisez jamais une entrée, même si la carte est retirée du jeu.
- La limite est de 128 numéros.

## Validation

Un code est refusé si :

- il n'a pas exactement la longueur attendue ou n'est pas du Base64 valide ;
- la somme de contrôle est fausse (v2) ou le remplissage n'est pas nul (v1) ;
- un chiffre dépasse 5, ou une carte est inconnue ou en double ;
- les cartes ne mènent pas à une solution unique, celle du code.

## Exemples

### Casse-tête facile
- **Solution** : Saphir 4, Topaze 4, Améthyste 1
- **Cartes** :
  1. `A_equality_amethyst_1` (règle A)
  2. `A_equality_saphir_4` (règle A)
  3. `A_equality_topaze_1` (règle B)
  4. `A_parity_topaze` (règle A)
  5. `A_equality_topaze_4` (règle A)
- **Code v2** : `ozheQUncQ1E`
- **Code v1** : `b9YthjNVjQ`

### Casse-tête expert
- **Solution** : Saphir 2, Topaze 3, Améthyste 1
- **Cartes** :
  1. `A_equality_topaze_3` (règle A)
  2. `B_compare_eq_amethyst_topaze` (règle B)
  3. `C_odds_eq1` (règle B)
  4. `A_parity_saphir` (règle A)
  5. `B_compare_eq_saphir_amethyst` (règle B)
  6. `D_at_least_one_2` (règle A)
  7. `A_threshold_topaze_lt3` (règle B)
  8. `D_sum_SA_gt_T` (règle B)
- **Code v2** : `vnxAWPLUbI1Lk9A`
- **Code v1** : `x1XusVJQdAZ6pA`

Ces exemples sont vérifiés par `src/lib/__tests__/shareCode.test.ts`.

## Obfuscation

Le XOR évite seulement de révéler la solution d'un coup d'œil. Ce n'est pas une protection : toute personne qui lit le code source peut décoder un casse-tête.

---

Pour toute modification du format, mettre à jour ce document.
