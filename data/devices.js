// Catalogue facts are separate from UI and prompt generation. See docs/device-support.md.
export const GUIDE = 'https://playa2021git.github.io/reinvent-device-guide/';
const pin = (key,label,allowed=['P0','P1','P2']) => ({key,label,kind:'pin',allowed,required:true,sharing:'exclusive'});
const builtin = (id,name,group,description,opcode,extra={}) => ({id,name,group,builtIn:true,connection:'micro:bit内蔵',fields:[],description,status:'source',support:'Microbit Moreに対応命令あり（実機確認は別途必要）',opcode,...extra});
const external = (id,name,group,description,connection,fields,opcode,extra={}) => ({id,name,group,builtIn:false,connection,fields,description,status:'conditional',support:'汎用の入出力命令あり。装置の配線・電源・動作は先生と確認',opcode,...extra});
export const DEVICES = [
 builtin('buttons','A・Bボタン','S','ボタンが押されたことを調べる。','isButtonPressed'),
 builtin('touch','タッチロゴ','S','金色のロゴに触れたことを調べる。','whenTouchEvent',{note:'micro:bit V2の機能です。'}),
 builtin('light','明るさセンサ','S','まわりの明るさを調べる。','getLightLevel'),
 builtin('temperature','温度センサ','S','本体の温度を調べる。','getTemperature'),
 builtin('microphone','マイク','S','音の大きさを調べる。音の種類を見分けるAIとは別です。','getSoundLevel',{note:'micro:bit V2の機能です。'}),
 builtin('accelerometer','加速度センサ（X・Y・Z）','S','傾き・揺れ・動きを調べる。','getAcceleration'),
 builtin('compass','コンパス／磁気','S','方角や磁気を調べる。','getCompassHeading / getMagneticForce'),
 external('pir','人感センサ HC-SR505','S','人などが動いたことを調べる。','デジタル入力',[pin('signal','信号（OUT）')],'isPinHigh'),
 external('soil','土壌水分センサ','S','土の湿り具合を数字で調べる。','アナログ入力',[pin('signal','信号（アナログ）')],'getAnalogValue',{note:'V3のアナログレベルは約0〜100。含水率とは異なるので、乾いた土と湿った土で校正する。'}),
 external('distance','超音波距離センサ HC-SR04','S','物までの距離を調べる。','TRIG・ECHOの2本',[pin('trig','TRIG（合図を送る）'),pin('echo','ECHO（反射を受け取る）')],'b2ssonar_distance',{support:'V3標準で測距可能。5V版HC-SR04は外部5V電源・共通GND・Echoの電圧変換が必要。Echoをmicro:bitへ直結しない。',note:'V3標準の超音波距離センサ（b2ssonar）を使い、測定開始は１回。5V版は外部5V電源・共通GND・Echoの電圧変換が必要。Echoは直結禁止。測定無効時の0は距離判定に使わず、安全な動作を指定してください。'}),
 external('scale','重量センサ','S','載せたものの重さをgで調べる。','Grove・I2C（2本の通信線を使う接続）',[
 {key:'scl',label:'SCL（クロック）',kind:'fixed',value:'P19',sharing:'i2c'},
 {key:'sda',label:'SDA（データ）',kind:'fixed',value:'P20',sharing:'i2c'},
 ],'b2sscale_connected / b2sscale_weight / b2sscale_tare',{support:'Grove Shieldの配線・電源を先生と確認',note:'Mini ScalesはV3の重量センサを使い、接続を確認してから重さ（g）を読む。未接続と0gを区別し、風袋引きは必要なときに安定後1回。',memoPlaceholder:'例：水皿を載せて、皿と水を合わせた重さを測る。'}),
 builtin('radioRx','無線で受け取る','S','相手の基板から届いた値で動かす。','b2sradio_whenNumber / b2sradio_whenString / b2sradio_whenValue',{support:'V3 無線',note:'相手と同じグループとデータの種類をメモしよう。',memoPlaceholder:'例：グループ2、傾きを数値で受信'}),
 builtin('radioTx','無線で送る','A','もう1台の基板へ値を送る。','b2sradio_sendNumber / b2sradio_sendString / b2sradio_sendValue',{support:'V3 無線',note:'グループ、何をどの種類で送るかをメモしよう。',memoPlaceholder:'例：グループ2、重さを数値で送信'}),
 external('lamp','外付けLEDランプ','A','端子につないだLEDの明るさを変える。','PWM出力',[pin('signal','信号（PWM）')],'setAnalogOut',{note:'アナログ出力は0〜100％。電流制限と配線は先生に確認し、内蔵5×5表示と区別する。'}),
 builtin('led','5×5 LED','A','micro:bitの画面に文字やマークを出す。','displayMatrix / displayText',{note:'内蔵LED。月・星・ハートなど45種のアイコン、独自パターン、文字を指定できます。'}),
 builtin('speaker','スピーカー','A','音を鳴らして知らせる。','b2smusic_playNote / b2smusic_rest / playTone',{note:'V3の基板音楽で内蔵スピーカーを鳴らす。音名・拍・休符・テンポ・音量を指定でき、音階は「終わるまで」で順番に再生。',memoPlaceholder:'例：120 BPM、ドレミを各1/2拍、音量50％'}),
 external('servo','180°サーボモータ（SG90）','A','決めた角度まで動かす。','サーボ信号',[pin('signal','信号（サーボ）')],'setServo',{note:'電源とGNDの接続も先生と確認してください。'}),
 external('vibrator','振動モータ','A','振動の強さを変えて知らせる。','Grove Shield・PWM（P14・P15・P16）',[pin('signal','信号（PWM）',['P14','P15','P16'])],'setAnalogOut'),
 external('pump','デジタルマイクロポンプ','A','水や空気を送る。','Grove・デジタル出力',[pin('signal','信号（ON・OFF）',['P0','P1','P2'])],'setDigitalOut',{note:'教材のポンプ用モジュールを想定しています。ポンプ本体を端子へ直結せず、Grove Shieldの実際の信号ピン・電源を確認してください。動かす時間と停止条件も決めましょう。'})
];
export const AI_MODES = {
 none:{name:'使わない'},
 image:{name:'画像認識',support:'TM2Scratchに画像モデルURL・ラベル・イベントの命令あり。'},
 sound:{name:'音の分類（Teachable Machine）',support:'TM2Scratchで学習した音のラベルを判定します。話した自由な文章を文字へ変換する機能ではありません。'},
 speech:{name:'音声認識（音声→文字）',support:'Speech2Scratchで話した言葉を文字データへ変換します。マイク許可・認識環境を確認してください。'},
 pose:{name:'ポーズ認識',support:'Teachable Machineのポーズ分類モデルのB2S連携は未確認。PoseNet2Scratchの姿勢検出を同じ対応とは扱いません。'}
};
export const findDevice = id => DEVICES.find(d=>d.id===id);
