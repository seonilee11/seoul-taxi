# 그림과 소리 지시문

코드로만 만든 게임에 힉스필드 그림과 소리를 입힐 때 실제로 쓴 지시문입니다.

완성된 게임은 [game.html](game.html)에서 직접 운전해 볼 수 있습니다. 화면 설정에서 1편과 2편 모습을 바꿔 비교해 보세요.

## 쓰는 순서

1. 힉스필드 이미지 생성에 아래 영어 지시문을 그대로 붙여 넣습니다.
2. 나온 그림을 내려받아 Claude에게 게임 코드와 함께 줍니다.
3. 마지막 장의 한국어 지시문으로 게임에 입혀 달라고 합니다.

내 게임에 맞게 바꿀 곳은 장소와 물건 이름입니다. 칸 수, 정면, 그림자 없음, 글자 없음 조건은 그대로 두세요. 이 조건이 빠지면 그림을 게임에 붙일 때 이음새가 보입니다.

| 만든 것 | 쓴 모델 | 비용(크레딧) |
| --- | --- | --- |
| 거리 표면 그림 7장 | Nano Banana 3 | 장당 2 |
| 택시 네 방향 그림 | Nano Banana 3, Seedream 5.5 | 2, 2.5 |
| 택시 뒷면 표면 | Seedream 5.5 | 2.5 |
| 입체 모델 변환 | Hunyuan 3D v3.1 | 27 |
| 효과음 5종 | Mirelo SFX 2.0 | 모두 9.6 |

비용은 2026년 12월 28일에 실제로 쓴 값이며, 요금제와 시기에 따라 달라질 수 있습니다.

## 그림 지시문

### 가게 안

가게 여덟 곳을 한 장에 담았습니다.

```text
Texture atlas for a video game: an exact grid of 2 columns and 4 rows, eight equal 2:1 rectangles touching each other with no gaps, borders, margins or labels. Each rectangle is a straight-on, perfectly frontal orthographic photo of one ordinary Korean street shop front at night, showing only the glass frontage from floor to ceiling, filling its rectangle edge to edge: aluminium door and window frames, warm or cool interior light on, real interior visible through the glass. The eight shops: 1 convenience store shelves, 2 small restaurant with tables and steel chairs, 3 pharmacy counter with shelves, 4 hair salon with mirrors, 5 fruit and grocery store with crates, 6 laundry with hanging clothes in plastic, 7 closed shop with a grey metal roller shutter, 8 cafe counter with stools. Slightly worn, everyday, documentary photo look, natural colours, slight reflections and dust on glass. No readable text, no logos, no brand packaging, no people.
```

### 위층 창문

불 켜진 창 여덟 개와 꺼진 창 여덟 개입니다.

```text
Texture atlas for a video game: an exact grid of 4 columns and 4 rows, sixteen equal squares touching each other with no gaps, margins or labels. Each square is a perfectly frontal orthographic photo of one upper-floor window of an old Korean commercial building at night, the aluminium sliding window frame filling the square edge to edge. Eight of the squares are lit from inside: office ceiling with fluorescent tubes, yellow curtains, half-drawn vertical blinds, frosted film, private academy classroom, plants on the sill, stacked boxes, paper-covered glass glowing. The other eight are dark: black glass with faint street reflections, closed curtains, rusty security bars, dusty glass, a tinted film. Lit and dark squares mixed like a chessboard. Realistic, worn, water stains on frames, documentary photo look. No text, no people, no logos.
```

### 건물 벽

타일, 벽돌, 콘크리트, 석재 네 가지입니다.

```text
Material texture atlas: an exact grid of 2 columns and 2 rows, four equal squares touching each other with no gaps, margins or labels. Each square is a flat, perfectly frontal photo scan of a weathered exterior wall of a 1980s to 1990s Korean commercial building, evenly and diffusely lit with no shadows, uniform pattern from edge to edge, covering about 3 metres. Top left: small beige rectangular ceramic facade tiles with dark grout and rain streaks. Top right: red-brown brick with pale mortar, slight efflorescence. Bottom left: painted concrete stucco in light grey with water stains and hairline cracks. Bottom right: grey polished granite panels with joints and grime. No windows, no doors, no text, no objects, no perspective.
```

### 도로와 보도

아스팔트 두 가지, 보도블록, 점자블록입니다.

```text
Material texture atlas: an exact grid of 2 columns and 2 rows, four equal squares touching each other with no gaps, margins or labels. Each square is a flat top-down photo scan of a ground surface in Seoul, evenly and diffusely lit with no shadows, no puddles, uniform from edge to edge. Top left: worn dark asphalt road with visible mixed aggregate stones, fine cracks, about 2 metres wide. Top right: old asphalt with tar-sealed crack lines and a patched area, about 4 metres wide. Bottom left: Korean sidewalk interlocking concrete paver blocks, small rectangular blocks 20 by 10 centimetres in mixed grey and dull red in running bond, dirty joints, a few chewing gum spots, about 2 metres wide. Bottom right: yellow tactile paving tiles with raised round dots, 30 centimetre tiles, scuffed, about 1.2 metres wide. No text, no objects, no perspective.
```

### 빈 간판

글씨 없는 간판만 만들고, 상호는 코드로 씁니다.

```text
Texture atlas for a video game on a pure black background, split in two exact halves. Left half: one tall vertical blank illuminated light-box shop sign, frontal, filling the left half edge to edge from top to bottom. Right half: two wide horizontal blank illuminated light-box shop signs stacked one above the other, each filling half the height edge to edge. All signs are plain white translucent flex-face panels with no text at all, thin worn aluminium frame at the very edges, uneven backlight showing faint vertical bright bands from fluorescent tubes inside, darker corners, light dust, rain streaks, small dead insects at the bottom, slight wrinkles in the fabric. Perfectly frontal, no perspective, realistic photo. No letters, no numbers, no logos.
```

### 포장마차

```text
Perfectly frontal orthographic photo of the long side of a Korean street food tent (pojangmacha) at night, filling the frame edge to edge with nothing around it: orange-red vinyl tarpaulin at the bottom third and along the top edge, a wide band of clear plastic vinyl window in the middle, slightly foggy with condensation and wrinkles, warm tungsten bulbs glowing inside, blurred silhouettes of four seated customers and a cook behind the plastic, steam, a steel counter with pots, thin steel frame poles, tarp folds, stitched seams, rope ties, rain droplets. Warm light glowing through the orange fabric. Realistic documentary photo, natural exposure. No text, no logos, no recognisable faces.
```

### 나뭇잎

```text
Foliage texture atlas: an exact grid of 2 columns and 2 rows on a pure flat white background. In each square, one dense leafy twig cluster of a Korean street tree (zelkova), photographed flat from the front, evenly and diffusely lit with no shadows, many small natural green leaves with visible veins, thin brown twigs, irregular natural outline, filling about 85 percent of its square and not touching the square borders. Four different clusters. Natural slightly dull late-summer green with a few yellowing leaves. No text, no objects.
```

### 택시 네 방향

기준이 될 택시 그림 한 장을 함께 넣고 씁니다. 나온 그림을 앞, 뒤, 왼쪽, 오른쪽으로 잘라 입체 모델 변환에 넣습니다.

```text
Vehicle turnaround reference sheet of the orange taxi from the reference image: exactly the same single car shown four times in a clean 2 by 2 grid on a plain uniform light grey background. Top left: straight front view. Top right: straight rear view. Bottom left: exact left side profile, car facing left. Bottom right: exact right side profile, car facing right. Orthographic telephoto look with no perspective distortion, camera at mid-body height, whole car visible with generous margin in every cell, all four at the same scale. Generic unbranded Korean mid-size sedan, muted orange paint, dry and clean, dark tinted opaque windows, black side mirrors, five double-spoke silver alloy wheels, slim rear LED lamps, simple front grille and LED headlamps, a small cream roof sign reading 택시 on front and rear, plain yellow rear and front licence plates with no text. Flat even shadowless studio light, no reflections of surroundings, no ground shadow. No logos, no emblems, no badges, no lettering on the body, no labels, no grid lines, no text besides the roof sign.
```

실제 판매 차와 닮게 나오면 이 문장으로 앞모습을 고칩니다.

```text
Edit this vehicle turnaround sheet. Keep the same 2 by 2 layout, positions, scale, camera, plain grey background, orange paint, wheels, rear lamps, roof sign and body proportions. Change only these things, consistently in all four views: 1) Redesign the front end into an original fictional car that does not resemble any existing production model: a body-coloured smooth nose with no chrome bar and no badge recess, one thin full-width horizontal LED light line, small rectangular headlamps under it, and a simple low black lower intake with plain horizontal slats. 2) A classic three-box sedan side profile with an upright rear pillar, a plain rectangular rear quarter window and black window trim instead of chrome. 3) All window glass solid uniform near-black, opaque, with no interior visible. 4) Both side mirrors black in every view. 5) Remove the roof antenna fin and the exhaust tip. No logos, no emblems, no lettering except 택시 on the roof sign, no ground shadow.
```

### 택시 뒷면의 빗물

입체 모델을 뒤에서 찍은 화면을 넣고 씁니다.

```text
Repaint this orthographic rear view of a taxi as a photorealistic surface texture. The outline, position, size and every edge must stay pixel-aligned with the input: same silhouette, rear window, trunk lid, spoiler lip, lamp shapes, bumper, wheels, mirrors, roof sign box. Do not move, rescale or reframe anything, keep the plain light grey background. Flat even diffuse lighting, no strong highlights, no cast shadows. Surface detail to add: real automotive orange paint with fine clearcoat grain, dense small rain droplets and a few run-down water streaks on the roof, rear window, trunk lid and bumper, light road grime along the lower bumper and around the wheel arches, crisp dark panel gaps around the trunk lid, black rubber window seal, dark tinted rear glass with thin heating lines, a wiped droplet pattern on the glass, detailed red LED tail lamps with light guides and clear lens texture, small round parking sensors in the bumper, tyre tread on the visible tyres. The licence plate is a blank plain yellow plate with a thin black border and no characters. The roof sign is plain blank cream plastic with no characters on any face. No text, no logos, no emblems anywhere.
```

## 효과음 지시문

계속 나는 소리는 5초, 한 번 나는 소리는 2.5초로 만들었습니다. 빼고 싶은 소리는 제외 문장에 따로 적습니다.

### 엔진, 5초

```text
Steady car engine at constant medium RPM, sedan, recorded close from behind near the exhaust, smooth continuous low hum, no gear change, seamless loop
제외: music, voice, horn, acceleration, start, stop, fade
```

### 젖은 타이어, 5초

```text
Car tires rolling fast on wet asphalt, constant hissing water spray, continuous steady, no engine, seamless loop
제외: music, voice, horn, engine, fade, skid
```

### 밤거리, 5초

```text
Busy city street at night after rain, distant traffic rumble, faint indistinct crowd chatter from street food stalls, soft water drips, wide ambience, seamless loop
제외: music, clear speech, siren, loud horn, fade
```

### 물웅덩이, 2.5초

```text
Car tire hitting a deep puddle, one big water splash with droplets falling after
제외: music, voice, horn
```

### 지나가는 차, 2.5초

```text
A single car passing by quickly on a wet road, whoosh with doppler, left to right
제외: music, voice, horn
```

## 게임에 입히는 지시문

그림과 게임 코드를 함께 주고 Claude에게 보냅니다. three.js로 만든 게임을 기준으로 정리한 문장입니다.

```text
첨부한 그림을 내 three.js 게임의 표면에 입혀 줘.

1. 가게와 창문 그림은 격자 칸 하나가 창 하나다. 창마다 다른 칸을 골라 붙이고, 밤에는 안쪽 불빛처럼 스스로 빛나게 해 줘.
2. 벽과 도로 그림은 실제 크기에 맞춰 반복해 줘. 벽은 한 칸이 약 3미터, 도로는 약 2미터다. 이음새가 보이지 않게 해 줘.
3. 간판 글씨는 지금처럼 코드로 쓰고, 빈 간판 그림은 불빛 얼룩으로만 겹쳐 줘.
4. 나뭇잎 그림은 흰 배경을 투명하게 만들어 써 줘.
5. 입히기 전과 후를 버튼 하나로 바꿔 볼 수 있게 해 줘.
6. 같은 위치에서 찍은 전후 사진을 보여 주고, 느려졌는지도 알려 줘.
```

```text
첨부한 효과음을 게임에 넣어 줘.

1. 엔진 소리는 속도와 가속에 따라 높낮이와 크기를 바꿔 줘.
2. 타이어 소리는 빨라질수록 커지게 해 줘.
3. 반복되는 소리는 이어지는 곳이 들리지 않게 겹쳐 줘.
4. 옆 차가 지나갈 때는 그 방향에서 소리가 나게 해 줘.
5. 휴대폰은 화면을 눌러야 소리가 나니 소리 버튼을 만들어 줘.
```

## 막혔던 점

| 문제 | 해결 |
| --- | --- |
| 번호판과 간판의 한글이 깨짐 | 글자 없는 그림을 만들고 글씨는 코드로 씀 |
| 택시 앞모습이 실제 차와 닮음 | 앞모습만 고치는 지시문을 한 번 더 씀 |
| 입체 모델의 뒷면이 흐릿함 | 뒤에서 찍은 화면을 다시 그려 그 위에 덮음 |
| 엔진 소리가 저음뿐임 | 중간 음을 보태 휴대폰 스피커에서도 들리게 함 |
| 그림을 입히니 화면이 너무 밝음 | 빛나는 세기를 낮추고 어두운 부분을 살림 |
