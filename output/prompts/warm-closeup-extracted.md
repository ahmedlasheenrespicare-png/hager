# Text extracted from `output/ref-prompt-screenshot.jpeg`

## Verbatim transcription (as typed in the screenshot, line breaks kept)

Prompt :- Create an image and don't change the facial features of image 2, from image 1 show me the
everything,composition":shot_type": "extreme_close_up",
"angle": "near_profile_three_quarter_right",
"framing": "tight_vertical_crop",
"focal_point": "right_eye_and_iris_catchlight",
"depth_of_field": "very_shallow",
"background":
"heavily_blurred_out_of_focus_warm_tones"subject":type":
"woman",
"visible_features":[
"defined_dark_eyebrow",
hazel_or_light_brown_eye_with_bright_catchlight",defined_
eyelashes_with_subtle_dark_liner_or_mascara",straight_to_
slightly_upturned_nose_profile",softly_parted_or_relaxed_li
ps_with_natural_rosy_tone",
cheek_and_forehead_skin"expression":
"calm_contemplative_neutral",
"skin_texture":
"natural_pores_fine_lines_and_subtle_imperfections_with_d
ewy_highlights"hair": color":
"dark_brown_to_auburn_highlightplacement":loose_strands
_draped_across_forehead_eye_bridge_of_nose_and_cheek",
"appearance":
"fine_individual_strands_catching_warm_back_and_side_lig
ht"lighting_and_color": lighting_style":
"cinematic_warm_side_and_rim_lighting",highlights,bright_
specular_highlights_on_eye_bridge_of_nose_upper_lip_and_
hair_strands",
"shadows":
"soft_warm_shadows_along_cheek_and_lower_face",color_p
alette":warm_amber",golden_ochre",terracotta_and_soft_r
ose",deep_espresso_brown",muted_earthy_background_ton
es"color_grading":
"warm_film_like_tone_with_soft_contrast"style_and_mood":
aesthetic": "cinematic_editorial_portrait",
mood"intimate_moody_reflective_and_raw"Show me the
exactly everything from image 1just replace the girl face
from image and adjust the girl face from image 2 into new
image. Highlighted brown hair .9:16 ratio.

## Cleaned / structured version (same content, tags repaired)

Instruction: Create an image and do not change the facial features of image 2; take everything from
image 1 (composition, lighting, colour) and replace the face in image 1 with the face from image 2.
Highlighted brown hair. 9:16 ratio.

```
composition:
  shot_type:          extreme_close_up
  angle:              near_profile_three_quarter_right
  framing:            tight_vertical_crop
  focal_point:        right_eye_and_iris_catchlight
  depth_of_field:     very_shallow
  background:         heavily_blurred_out_of_focus_warm_tones

subject:
  type:               woman
  visible_features:
    - defined_dark_eyebrow
    - hazel_or_light_brown_eye_with_bright_catchlight
    - defined_eyelashes_with_subtle_dark_liner_or_mascara
    - straight_to_slightly_upturned_nose_profile
    - softly_parted_or_relaxed_lips_with_natural_rosy_tone
    - cheek_and_forehead_skin
  expression:         calm_contemplative_neutral
  skin_texture:       natural_pores_fine_lines_and_subtle_imperfections_with_dewy_highlights

hair:
  color:              dark_brown_to_auburn
  highlight_placement: loose_strands_draped_across_forehead_eye_bridge_of_nose_and_cheek
  appearance:         fine_individual_strands_catching_warm_back_and_side_light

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

## Notes

- The screenshot is a 2/2 page; the first page (not provided) presumably holds the rest.
- The source text is machine-truncated mid-word in places (`li ps_`, `d ewy`, `hair": color"`) — reproduced
  as-is above and repaired in the cleaned version.
- The prompt targets a **woman ("girl face")**. Our character is male, so applying it needs the subject /
  visible_features / hair blocks swapped for his description, exactly like the previous adaptation.
