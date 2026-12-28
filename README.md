<div align="center">

# 서울 택시

**코딩 없이, Claude에게 말로 시켜서 만든 3D 택시 게임**

비 온 뒤 서울의 밤거리에서 3분 동안 손님을 태웁니다.<br>
게임, 소스, 그림, 효과음, 지시문까지 전부 무료로 공개합니다.

[![three.js](https://img.shields.io/badge/three.js-0.188-1c1d21?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Claude](https://img.shields.io/badge/made_with-Claude-c9661a?style=flat-square)](https://claude.ai)
[![License](https://img.shields.io/badge/license-GPL--3.0-5d5f66?style=flat-square)](LICENSE)
[![Install](https://img.shields.io/badge/설치-필요_없음-2f6b4f?style=flat-square)](#바로-하기)

[바로 하기](#바로-하기) · [만드는 법](GUIDE.md) · [지시문 모음](prompts.md) · [열두 가지 기술](#1편-단어-열두-개로-바뀐-화면) · [고쳐서 쓰기](#고쳐서-쓰기)

<table>
<tr>
<th width="50%">1편: 코드만으로</th>
<th width="50%">2편: 그림과 소리를 입혀서</th>
</tr>
<tr>
<td align="center"><a href="https://github.com/seonilee11/seoul-taxi/raw/main/videos/ep1.mp4"><img src="images/ep1.gif" width="300" alt="1편 미리보기. 색만 칠한 거리에 기술 열두 개가 하나씩 켜지며 비 온 밤거리로 바뀐다"></a></td>
<td align="center"><a href="https://github.com/seonilee11/seoul-taxi/raw/main/videos/ep2.mp4"><img src="images/ep2.gif" width="300" alt="2편 미리보기. 택시, 가게, 벽, 도로, 포장마차에 사실적인 표면이 차례로 입혀진다"></a></td>
</tr>
<tr>
<td align="center"><a href="https://github.com/seonilee11/seoul-taxi/raw/main/videos/ep1.mp4">소리 있는 영상 받기 (48초)</a></td>
<td align="center"><a href="https://github.com/seonilee11/seoul-taxi/raw/main/videos/ep2.mp4">소리 있는 영상 받기 (44초)</a></td>
</tr>
</table>

</div>

> **In English:** A 3D Seoul taxi game built by talking to Claude, using three.js. Download the ZIP and open `game.html`; no install, no internet needed. The full step-by-step guide and every prompt are included (guide in Korean, image and sound prompts in English).

## 바로 하기

1. 위쪽 초록색 **Code** 버튼을 누르고 **Download ZIP**을 고릅니다.
2. 압축을 풀고 `game.html`을 더블클릭합니다.

설치할 것도, 인터넷도 필요 없습니다. 크롬이나 엣지를 권합니다.

| 조작 | 컴퓨터 | 휴대폰 |
| --- | --- | --- |
| 방향 | <kbd>←</kbd> <kbd>→</kbd> | 왼쪽, 오른쪽 |
| 속도 | <kbd>↑</kbd> <kbd>↓</kbd> | 가속, 감속 |
| 후진 | 멈춘 뒤 <kbd>↓</kbd> 길게 | 멈춘 뒤 감속 길게 |

- 노란 구역에 세우면 손님이 타고 내립니다.
- 급한 손님은 빨리, 멀미 손님은 천천히 가야 팁이 많습니다.
- 사고는 1,000원을 깎고, 아슬아슬하게 비켜 가면 300원을 더합니다.
- **화면 설정**에서 기술 열두 개와 1편, 2편 모습을 직접 켜고 끌 수 있습니다.

## 어떻게 만들었나

```mermaid
flowchart LR
  A[1. 기본 장면<br>색만 칠한 상자] --> B[2. 기술 12개<br>하나씩 켜기]
  B --> C[3. 게임 규칙<br>손님, 요금, 충돌]
  C --> D[4. 그림 입히기<br>힉스필드]
  D --> E[5. 소리 넣기<br>힉스필드]
  E --> F[6. 영상으로 뽑기]
```

사람이 한 일은 **무엇을 원하는지 말하고, 화면을 보고, 이상한 곳을 짚는 것**입니다. 코드는 Claude가 썼습니다. 3번까지는 Claude와 three.js만 있으면 됩니다.

**처음부터 따라 하는 순서와 단계별 지시문은 [만드는 법](GUIDE.md)에 있습니다.**

## 1편: 단어 열두 개로 바뀐 화면

"더 진짜처럼"이라고 하면 AI는 무엇을 고쳐야 할지 모릅니다. 대신 기술 이름을 하나씩 말했습니다. 이미지 파일은 한 장도 쓰지 않았습니다.

![기술 열두 개를 하나씩 켠 장면. 낮의 단순한 거리에서 비 온 밤거리로 바뀐다](images/twelve.jpg)

<details>
<summary><b>열두 단어와 지시문 펼치기</b></summary>

| | 단어 | 이렇게 지시합니다 | 확인할 것 |
| --- | --- | --- | --- |
| 1 | 절차적 노이즈 | 바닥과 벽에 노이즈로 얼룩, 균열, 보수 자국을 만들어 줘. 이미지 파일은 쓰지 마. | 가까이서 알갱이가 보이는가 |
| 2 | 노멀 맵 | 노이즈에서 요철을 계산해 빛에 반응하게 해 줘. 형태는 바꾸지 마. | 균열이 파인 것처럼 보이는가 |
| 3 | 러프니스 맵 | 젖은 곳은 매끈하게, 마른 곳은 거칠게 반사율을 나눠 줘. | 젖은 자리만 빛나는가 |
| 4 | 앰비언트 오클루전 | 물체가 바닥과 만나는 곳과 구석에 부드러운 음영을 넣어 줘. | 물체가 떠 보이지 않는가 |
| 5 | HDRI 하늘 | 비 갠 도시의 밤을 환경광으로 써 줘. 하늘과 건물 불빛이 물체에 비쳐야 해. | 시간대가 한눈에 읽히는가 |
| 6 | 부드러운 그림자 | 멀어질수록 경계가 흐려지는 그림자를 넣어 줘. | 그림자가 바닥까지 닿는가 |
| 7 | 평면 반사 | 고인 물에 간판과 차가 거울처럼 비치게 해 줘. 물결로 살짝 흔들어 줘. | 실제 간판과 비친 색이 맞는가 |
| 8 | 서브서피스 스캐터링 | 천막 안 전구 빛이 천을 통과해 은은하게 퍼지게 해 줘. | 천이 스스로 빛나는 듯한가 |
| 9 | 파티클 | 바퀴가 물을 튀기게 해 줘. 물방울과 물안개를 나눠 줘. | 바퀴 위치에서 시작하는가 |
| 10 | 볼류메트릭 라이트 | 전조등과 가로등 빛이 공기 중에 빛기둥으로 보이게 해 줘. | 주인공을 가리지 않는가 |
| 11 | 모션 블러 | 배경만 진행 방향으로 흐리고, 주인공 차는 선명하게 둬. | 속도감이 있는가 |
| 12 | 컬러 그레이드 | 어두운 곳은 푸르게, 밝은 곳은 따뜻하게 하고 불빛이 번지게 해 줘. | 글자가 빛에 묻히지 않는가 |

</details>

## 2편: 그림과 소리를 입힌 화면

같은 게임, 같은 순간입니다. 힉스필드로 만든 그림 일곱 장과 입체 모델 하나를 입혔습니다.

![왼쪽은 코드로만 만든 1편, 오른쪽은 힉스필드 그림을 입힌 2편](images/compare.jpg)

| 바꾼 것 | 방법 |
| --- | --- |
| 택시와 주변 차 | 네 방향 그림을 입체 모델로 바꾸고 표면을 다시 그림 |
| 가게와 창문 | 가게 8곳, 창문 16개를 격자 그림 두 장으로 만들어 나눠 붙임 |
| 벽, 도로, 보도 | 정면에서 찍은 재질 그림을 이어 붙임 |
| 간판 | 빈 간판만 그림으로, 글씨는 코드로 |
| 효과음 | 엔진, 젖은 타이어, 밤거리, 물웅덩이, 지나가는 차 |

쓴 지시문은 [prompts.md](prompts.md)에 원문 그대로 있습니다.

## 들어 있는 것

```
seoul-taxi
├─ game.html       게임. 이 파일 하나로 실행됩니다
├─ index.html      지시문을 버튼으로 복사하는 안내 페이지
├─ GUIDE.md        처음부터 만드는 법
├─ prompts.md      그림, 소리, 코드 지시문
├─ videos/         1편, 2편 영상
└─ src/            소스 코드
   ├─ world.js     거리, 건물, 간판, 나무
   ├─ surface.js   기술 12개가 들어 있는 표면 계산
   ├─ cars.js      1편의 차
   ├─ model.js     2편의 입체 모델
   ├─ fx.js        물보라, 빛기둥, 번짐, 색
   ├─ sound.js     속도에 따라 바뀌는 소리
   ├─ game.js      손님, 요금, 다른 차, 충돌
   └─ assets/      그림, 효과음, 입체 모델
```

## 고쳐서 쓰기

코드를 몰라도 됩니다. 이 폴더를 Claude에게 주고 "택시를 버스로 바꿔 줘", "우리 동네 간판으로 바꿔 줘"처럼 말하면 됩니다. 고친 뒤 게임 파일을 새로 만들 때만 [Node.js](https://nodejs.org)가 필요합니다.

```
npm install
npm run build
```

그림만 바꾸려면 `src/assets/`에서 같은 이름의 파일을 바꾸고 위 명령을 실행합니다.

## 사용 조건

- **코드:** [GPL-3.0](LICENSE), Copyright (C) 2026 HS LABS. 고쳐서 배포하면 그 코드도 같은 조건으로 공개해야 합니다.
- **그림, 효과음, 입체 모델:** 힉스필드로 만들었습니다. 힉스필드 약관에 따라 AI 모델 학습에는 쓸 수 없습니다.
- **영상 내레이션:** AI 음성입니다.
- **three.js:** MIT, Copyright © 2010-2026 three.js authors

도움이 됐다면 위쪽 **Star**를 눌러 주세요. 만들다 막힌 점은 **Issues**에 남겨 주시면 됩니다.
