# 装置の対応状況と、先生と確認したいこと

V3版。教材への掲載と、Block2Scriptでそのまま実機を動かせることは別です。このアプリは装置や動作の情報を整理するもので、接続・実機動作を保証するものではありません。

## 確認に使った資料
- [Block2Script V3](https://playa2021git.github.io/block2script-v3/) 共通HEX 1.0.3、USB接続。旧MakeCode資料の拡張追加はV3の重量センサには不要。

- [再発明デバイスガイド](https://playa2021git.github.io/reinvent-device-guide/) — [装置データ](https://github.com/playa2021git/reinvent-device-guide/blob/f6f69849ac4c42f65a7cf3b95b14878ce2ccd415/js/devices.js)
- [Block2Script](https://github.com/playa2021git/block2script/tree/732e0d4e7a465477168f595ae5d9313764ff8e14) の固定取得元Microbit More：`7d7b216ac046f03472cfe5de267ca7db9ae0e877`。[命令定義](https://github.com/microbit-more/mbit-more-v2/blob/7d7b216ac046f03472cfe5de267ca7db9ae0e877/src/vm/extensions/block/index.js)と[端子定義](https://github.com/microbit-more/mbit-more-v2/blob/7d7b216ac046f03472cfe5de267ca7db9ae0e877/src/vm/extensions/block/microbit-more.js)を照合。
- [pxt-mini-scales](https://github.com/playa2021git/pxt-mini-scales/tree/d86fe57a2a47f931e5fe527e167c99cccb87e488) — READMEとmini-scales.ts。
- [micro:bitの端子仕様](https://tech.microbit.org/hardware/edgeconnector/) — 標準I2CはSCL=P19、SDA=P20。
- TM2Scratchの固定取得元：`champierre/tm2scratch` の `d018790a8afbb2bfc793ea6b8b5ef4b4e5abbd1e`。

## 選択できる装置

|区分|装置|B2S側で確認できたこと|残る確認|
|---|---|---|---|
|S・内蔵|A・Bボタン、タッチロゴ、明るさ、温度、マイク、加速度、コンパス／磁気|Microbit Moreに対応する命令定義あり|実機・ファームウェア・接続。ロゴ／マイクはV2|
|A・内蔵|5×5 LED、スピーカー|表示・音の命令定義あり|実機・接続。本体スピーカーはV2|
|S・外付け|人感センサ HC-SR505|デジタル入力命令あり|電圧・配線・装置固有の動作|
|S・外付け|土壌水分センサ|アナログ入力命令あり|配線・実測したしきい値|
|S・外付け|超音波距離センサ HC-SR04|V3 標準 b2ssonar|V3の「超音波距離センサ」でcmを測れる。TrigとEchoはP0・P1・P2から異なる2端子を専用に使う。仮想基板はTrig=P0、Echo=P1。5V版HC-SR04は外部5V電源・共通GND・Echoの電圧変換が必要。Echoをmicro:bitへ直結しない。|
|S・外付け|重量センサ（Mini Scales）|V3標準の接続判定、g、風袋引き|Grove Shield I2C。未接続と0gを区別|
|S・A|無線受信・送信|V3標準、両側でグループと型を合わせる|PCと基板を2組|
|A|外付けLEDランプ|PWM 0〜100％|抵抗・配線を確認|
|A・外付け|180°サーボモータ（SG90）|サーボ角度出力命令あり|配線・電源・機械的な角度範囲|
|A・外付け|振動モータ|PWM（アナログ）出力命令あり|Grove Shield経由でP14/P15/P16を選択。電源・配線を確認|
|A・外付け|デジタルマイクロポンプ|デジタル出力命令あり|教材のGroveポンプ用モジュールでP0/P1/P2を選択。電源、給水時間・停止・再動作条件を確認|

外付け信号線は基本的にP0/P1/P2を使います。振動モータはGrove Shield経由のP14/P15/P16に限定し、デジタルマイクロポンプはGrove接続のP0/P1/P2に限定します。初期値は未選択です。3V/5V/GNDは制御端子の選択肢に混ぜず、装置説明と実物で確認します。

重量センサのSCL/SDAは固定。共通HEX 1.0.3でUSB接続し、接続確認後に測定。風袋引きは基準の状態で1回。

外付けLEDは授業の実機試験例に基づく候補です。ブザーやDCモータの端子への直結は想定しません。

## AIの扱い

- **画像認識**：TM2Scratchには画像モデルURL・ラベル・画像ラベルイベントの命令あり。
- **音声認識**：TM2Scratchには音声モデルURL・ラベル・音声ラベルイベントの命令あり。実マイクでの動作は別途確認。
- **ポーズ認識**：Teachable Machineのポーズ分類モデルを読み込む対応は未確認。PoseNet2Scratchが姿勢を検出できることを根拠に、TMのポーズClassが利用できるとは判断しない。指示文に未確認と明示する。

モデルURLは任意。画像・音声のURL命令は確認できたが、選択した実際のモデル・読み込み済み拡張が不明な場合もあるため、未入力でも生成を認めGemへ確認事項として伝える。アプリから外部モデルを取得したり、Classを検証するため外部へ送信したりはしない。

## 端子共有と入力チェック

- 通常の信号端子を複数装置で使う場合、またはTRIG/ECHOで同じ端子を使う場合は生成を止める。
- I2CのSCL/SDA共有は警告を表示する。I2Cアドレスは入力させず、複数装置の共有可否は先生と実物で確認する。
- 内蔵装置は外付け端子不要。同じ内蔵装置を複数の用途でリストに入れても、本体が増えたと判断しないようGem／授業で確認する。
- Classは改行で分け、文字列を変更しない。同名重複と空白だけの行はエラー。大文字小文字や前後空白が異なるClassは別名として保持する。JSON配列で出力するため、引用符・改行以外の空白も区別できる。

## 既製品「夜間防犯ライト」

明るさセンサ（内蔵）と人感センサ HC-SR505を使い、明るさが10未満かつ人感センサがONの間だけ、micro:bitの25個のLEDをすべて点灯します。明るさが10以上、または人感センサがOFFならすべて消灯し、両条件を満たすと再び点灯します。AIは使用しません。人感センサの信号端子は実際の配線に合わせて選ぶため、未選択で読み込みます。
