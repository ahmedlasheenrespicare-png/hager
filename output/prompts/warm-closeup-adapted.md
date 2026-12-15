# Warm extreme close-up — adapted to our character

Source: `output/prompts/warm-closeup-extracted.md` (screenshot, user-supplied).
Rule applied: composition / angle / framing / focal point / DOF / background / lighting / colour /
grading / mood / ratio stay **verbatim**; only `subject` + `hair` are swapped for our character.

## Adapted prompt (English, ready to run)

Extreme close-up cinematic editorial portrait, 9:16 vertical.

```
composition:
  shot_type:          extreme_close_up
  angle:              near_profile_three_quarter_right
  framing:            tight_vertical_crop
  focal_point:        right_eye_and_iris_catchlight
  depth_of_field:     very_shallow
  background:         heavily_blurred_out_of_focus_warm_tones

subject:
  type:               young man in his early twenties
  visible_features:
    - defined thick dark eyebrow
    - dark brown almond eye with bright catchlight
    - defined eyelashes
    - straight nose profile
    - softly relaxed lips with natural tone
    - thin moustache with a short chin beard and light cheek stubble
    - warm light-olive cheek and forehead skin
  expression:         calm_contemplative_neutral
  skin_texture:       natural_pores_fine_lines_and_subtle_imperfections_with_dewy_highlights

hair:   # corrected 2026-12-14 — must be his own cut, no strands over the face
  color:              black-brown with warm highlights
  cut:                short glossy black curly hair, tight tapered sides, soft natural volume on top,
                      matte finish, no long strands falling across the face
  appearance:         fine_individual_curls_catching_warm_back_and_side_light

lighting_and_color:
  lighting_style:     cinematic_warm_side_and_rim_lighting
  highlights:         bright_specular_highlights_on_eye_bridge_of_nose_upper_lip_and_hair_strands
  shadows:            soft_warm_shadows_along_cheek_and_lower_face
  color_palette:      warm_amber, golden_ochre, terracotta_and_soft_rose, deep_espresso_brown,
                      muted_earthy_background_tones
  color_grading:      warm_film_like_tone_with_soft_contrast

style_and_mood:
  aesthetic:          cinematic_editorial_portrait
  mood:               intimate_moody_reflective_and_raw
```

Final line of the source kept: replace the face with our character's, highlighted brown hair, **9:16**.

## Takes

- `warm-closeup-3.png` — near-profile 3/4 (source angle), ref = `ref-character-source.png`
- `warm-closeup-4.png` — near-profile 3/4, refs = user upload + `character-face-ref.png`
- `warm-closeup-5.png` — frontal (extra take, likeness readable), ref = `character-face-ref.png`

## Notes

- Source is a 2/2 screenshot; page 1 was not provided.
- The source targets a woman; `woman` → young man, and the feature/hair lists are re-pointed at our
  character (thick dark brows, dark brown almond eyes, straight nose, thin moustache + short chin beard,
  glossy black-brown curls).
- Face will be finished with the head-paste pass (real head from `output/ref-character-source.png`),
  because prompt-only rendering does not hold his likeness.
