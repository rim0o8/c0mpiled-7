要件定義書: Networking Memory Copilot（Hackathon MVP / Neo4j + Graphiti版）

1. 文書概要

1.1 文書名

Networking Memory Copilot Hackathon MVP 要件定義書

1.2 目的

本書は、対面イベント・商談・会食などで会った相手との会話内容を簡単に記録し、人物ごとの接点履歴と次アクションを振り返れるプロダクトのハッカソン向けMVP要件を定義するものである。

1.3 背景

ネットワーキングや商談では、会った相手や話した内容、相手の関心、次に何をすべきかを忘れやすい。既存のCRMやメモアプリでは、こうした会話文脈が人物ごとに継続的に整理されにくい。

本プロダクトは、会話メモをもとに人物・話題・接点を構造化し、人物中心のナレッジグラフ として蓄積することで、この課題を解決する。

1.4 本MVPの狙い

本MVPの狙いは、Neo4j + Graphiti による relationship memory の体験を短時間でデモ可能にすること である。
本番運用レベルの精度や完全自動化は目指さず、以下を成立させる。
	•	会話メモから人物・話題・次アクションを抽出できる
	•	その結果をナレッジグラフとして保存できる
	•	人物ごとに過去の接点履歴を表示できる
	•	デモデータを使って「記憶が蓄積されている」ことを見せられる

⸻

2. スコープ

2.1 対象ユーザー
	•	イベント参加者
	•	B2B営業
	•	BizDev
	•	スタートアップ経営者

2.2 MVPで対象とする利用シーン
	•	イベント後に、会った相手との会話を振り返る
	•	商談後に、前回何を話したかを確認する
	•	人物ごとに次アクションを確認する

2.3 MVPで対象外とするもの
	•	リアルタイム会話中の介入
	•	常時録音
	•	speaker verification
	•	OCR
	•	名刺読み取り
	•	Gmail / CRM / Calendar の本格同期
	•	unresolved participant の高度管理
	•	チーム共同編集
	•	高度な権限制御・監査機能

⸻

3. プロダクトコンセプト

3.1 基本思想

本システムは、単なる連絡先管理ではなく、会話から得られた人物文脈をナレッジグラフとして蓄積する memory copilot である。

3.2 MVPで表現したい価値
	•	会話メモがあとで使える形に整理される
	•	人物ごとに接点履歴がつながる
	•	話題や関心が蓄積される
	•	次のフォローアップが分かる

⸻

4. MVPの完成イメージ

ユーザーはイベント後または商談後に、音声またはテキストで会話内容を入力する。
システムはその内容から人物名・組織名・話題・要約・次アクションを抽出する。
抽出結果は Graphiti レイヤーで整形され、Neo4j にナレッジグラフとして保存される。
人物詳細画面では、その人物に紐づく過去のエピソード、話題、次アクションを時系列で確認できる。

⸻

5. 業務要件

5.1 業務目標
	•	会った相手を思い出しやすくする
	•	会話内容を再利用しやすくする
	•	フォローアップ漏れを減らす

5.2 ハッカソンMVPの成功条件
	•	1回の入力から、会話要約と next action が表示される
	•	同一人物について、過去の接点履歴が2件以上見える
	•	グラフに人物・話題・エピソードの関係が保存される
	•	デモで「人物中心に記憶がつながる」ことが伝わる

⸻

6. MVP方針

6.1 入力方針

MVPでは、会話後にユーザーが短い音声メモまたはテキストメモを入力する方式 を採用する。
常時録音や完全自動収集は行わない。

6.2 人物識別方針

MVPでは、人物識別は以下の簡易方式とする。
	•	会話メモから抽出された人物名を使う
	•	既存 Person ノードと名前ベースで照合する
	•	一致しない場合は新規 Person を作成する
	•	必要に応じてユーザーが修正する
	•	デモでは seed データを事前投入する

6.3 グラフ方針

MVPでは、Neo4j + Graphiti を採用するが、扱うグラフは最小限とする。
複雑な canonical graph 運用ではなく、人物中心にエピソードと話題がつながること を優先する。

6.4 Graphiti方針

Graphiti は以下の最小責務に限定する。
	•	raw note の取り込み
	•	LLMによる構造化
	•	graph update payload の生成
	•	Neo4j への反映補助

高度な salience ranking や複雑な merge 戦略はMVPでは対象外とする。

⸻

7. 機能要件

7.1 会話入力機能

7.1.1 入力方法

システムは、会話内容を以下のいずれかで入力できなければならない。
	•	テキスト入力
	•	音声入力（任意実装）

7.1.2 入力項目

MVPでは、以下を入力可能とする。
	•	会話メモ本文
	•	日時
	•	場所またはイベント名（任意）

7.1.3 デモデータ投入

システムは、デモ用に事前投入された人物データおよび会話履歴データを保持できなければならない。

⸻

7.2 会話解析機能

7.2.1 要約生成

システムは、入力された会話メモから要約を生成できなければならない。

7.2.2 情報抽出

システムは、入力された会話メモから以下を抽出できなければならない。
	•	人物名
	•	組織名
	•	話題
	•	相手の関心
	•	次アクション

7.2.3 抽出結果編集

ユーザーは、抽出結果を確認し、必要に応じて編集できなければならない。

⸻

7.3 グラフ保存機能

7.3.1 グラフエンティティ

MVPでは、少なくとも以下のノードを扱えること。
	•	Person
	•	Episode
	•	Topic
	•	Organization（任意）
	•	FollowUpAction

7.3.2 グラフリレーション

MVPでは、少なくとも以下のリレーションを扱えること。
	•	(:Person)-[:PARTICIPATED_IN]->(:Episode)
	•	(:Episode)-[:ABOUT]->(:Topic)
	•	(:Person)-[:INTERESTED_IN]->(:Topic)
	•	(:Person)-[:WORKS_FOR]->(:Organization)（任意）
	•	(:Person)-[:FOLLOW_UP]->(:FollowUpAction)

7.3.3 グラフ反映

システムは、抽出結果をもとに Neo4j 上のグラフを作成または更新できなければならない。

7.3.4 seed graph

システムは、デモ用の seed graph を事前投入できなければならない。

⸻

7.4 人物管理機能

7.4.1 人物登録

システムは、人物を登録できなければならない。

7.4.2 人物紐付け

システムは、会話メモから抽出された人物候補を既存 Person に紐付けられなければならない。

7.4.3 新規人物作成

候補に一致する人物がいない場合、新規 Person を作成できなければならない。

⸻

7.5 エピソード管理機能

7.5.1 エピソード生成

システムは、1回の会話メモ入力から1つの Episode ノードを生成できなければならない。

7.5.2 エピソード保持項目

Episode には少なくとも以下を保持する。
	•	timestamp
	•	location または event_name
	•	raw_text
	•	summary

7.5.3 トピック紐付け

システムは、Episode に Topic を紐付けられなければならない。

⸻

7.6 フォローアップ支援機能

7.6.1 next action 生成

システムは、会話メモまたは Episode 情報から次アクション候補を生成できなければならない。

7.6.2 アクション保存

システムは、生成された next action を FollowUpAction ノードとして保存できなければならない。

7.6.3 メッセージ草案生成

システムは、簡単なフォローアップメッセージ草案を生成できてもよい。
ただし未実装でもMVP成立を妨げない。

⸻

7.7 表示機能

7.7.1 Home / Recap

システムは、トップ画面で少なくとも以下を表示できなければならない。
	•	今日追加した Episode
	•	今日会った Person
	•	next action 一覧

7.7.2 People List

システムは、人物一覧を表示できなければならない。

7.7.3 Person Detail

システムは、人物ごとに以下を表示できなければならない。
	•	名前
	•	所属
	•	関心トピック
	•	過去 Episode 一覧
	•	next action 一覧

7.7.4 Episode Detail

システムは、Episode ごとに以下を表示できなければならない。
	•	要約
	•	元メモ
	•	抽出トピック
	•	次アクション
	•	紐づく人物

7.7.5 Graph demo view（任意）

システムは、Neo4j に保存された関係の一部を簡易表示できてもよい。
ただし、未実装でもMVP成立を妨げない。

⸻

8. 非機能要件

8.1 性能
	•	テキスト入力から要約表示まで 10 秒以内を目標とする
	•	グラフ更新は 10 秒以内を目標とする
	•	人物詳細表示は 2 秒以内を目標とする

8.2 可用性
	•	デモ中に主要画面遷移と主要機能が停止しないこと
	•	失敗時も seed データを用いてデモ継続可能であること

8.3 セキュリティ

ハッカソンMVPでは最低限として以下に留める。
	•	通信の保護
	•	保存データへの基本的なアクセス制限

⸻

9. データ要件

9.1 Person
	•	person_id
	•	full_name
	•	company
	•	title
	•	notes

9.2 Episode
	•	episode_id
	•	timestamp
	•	location
	•	raw_text
	•	summary

9.3 Topic
	•	topic_id
	•	label

9.4 FollowUpAction
	•	action_id
	•	text
	•	status

9.5 Organization（任意）
	•	org_id
	•	name

9.6 データモデル方針

MVPでは Topic や Organization の正規化は簡易でよい。
厳密なマージや重複解消は対象外とし、デモ成立を優先する。

⸻

10. 画面要件

10.1 Home

表示項目
	•	今日の接点数
	•	今日追加した Episode 一覧
	•	next action 一覧

10.2 Add Memory

表示項目
	•	テキスト入力フォーム
	•	音声入力ボタン（任意）
	•	日時
	•	場所 / イベント名
	•	抽出結果確認欄

10.3 People List

表示項目
	•	人物一覧
	•	会社名
	•	最終接点日時

10.4 Person Detail

表示項目
	•	基本情報
	•	関心トピック
	•	Episode 履歴
	•	next action

10.5 Episode Detail

表示項目
	•	要約
	•	元メモ
	•	抽出情報
	•	紐づく人物

10.6 Graph Debug View（任意）

表示項目
	•	登録済みノード数
	•	登録済みリレーション数
	•	直近更新ノード一覧

⸻

11. システム構成要件

11.1 クライアント
	•	Webアプリを提供すること

11.2 バックエンド
	•	会話メモ保存API
	•	要約/抽出API
	•	Graph update API
	•	Person query API
	•	Episode query API

11.3 ストレージ
	•	グラフデータは Neo4j に保存すること
	•	補助的なアプリデータ保持が必要であれば Postgres または Supabase を併用してよい

11.4 AI処理

LLM を用いて以下を行う。
	•	要約
	•	人物名抽出
	•	トピック抽出
	•	next action 生成

音声入力を入れる場合は、ASRを追加利用する。

11.5 Graphiti レイヤー

Graphiti-like layer は以下を担当する。
	•	raw input の構造化
	•	graph payload 生成
	•	Neo4j 更新処理の仲介

⸻

12. 推奨技術構成

12.1 想定構成
	•	Frontend: Next.js
	•	Backend: Next.js API Routes または軽量BFF
	•	Graph DB: Neo4j
	•	Memory layer: Graphiti-like layer
	•	AI: LLM API
	•	Optional ASR: Whisper系API
	•	Seed data: Cypher または JSON seed

12.2 実装簡略化方針
	•	Person matching は名前一致ベースでよい
	•	Topic は単純文字列でもよい
	•	FollowUpAction は1 Episode あたり1件でもよい
	•	seed graph を厚めに用意し、記憶が蓄積しているように見せる

⸻

13. デモシナリオ要件

13.1 事前準備

以下のデモデータを事前投入する。
	•	5〜10人程度の Person
	•	各 Person に対する過去 Episode 1〜3件
	•	Topic ノード
	•	FollowUpAction ノード

13.2 デモフロー

デモでは少なくとも以下を見せられること。
	1.	新しい会話メモを入力する
	2.	AIが summary / person / topic / next action を抽出する
	3.	Graphiti レイヤーが graph update payload を生成する
	4.	Neo4j にノードとリレーションが保存される
	5.	Person Detail で過去履歴と今回の会話が並んで見える
	6.	Home / Recap で今日の接点と next action が見える

13.3 デモ時の見せ場
	•	「メモが graph に変換される」
	•	「前に会った相手との記憶がつながる」
	•	「話題や次アクションまで構造化される」

⸻

14. 制約事項
	•	OCRは実装しない
	•	常時録音は実装しない
	•	speaker verification は実装しない
	•	unresolved participant の高度管理は実装しない
	•	高度な graph merge / dedupe は実装しない
	•	本番運用向けの厳密な監査・権限制御は対象外とする

⸻

15. MVP範囲

15.1 MVPに含むもの
	•	テキスト入力
	•	音声入力（任意）
	•	AI要約
	•	人物名抽出
	•	トピック抽出
	•	next action 生成
	•	Neo4j への graph 保存
	•	Graphiti-like layer による graph update
	•	Person 一覧
	•	Person 詳細画面
	•	Episode 保存
	•	seed graph による過去履歴表示

15.2 優先度が下がるもの
	•	音声入力
	•	メッセージ草案生成
	•	Graph可視化画面
	•	Organization ノードの整備

15.3 MVPに含めないもの
	•	OCR
	•	speaker verification
	•	unresolved participant
	•	Gmail / Calendar 同期
	•	チーム機能
	•	紹介推薦
	•	高度な優先度スコアリング
	•	自動重複解消

⸻

16. 受け入れ条件

16.1 必須受け入れ条件
	•	新しい会話メモを1件登録できる
	•	登録時に要約・話題・next action が生成される
	•	結果が Neo4j に反映される
	•	会話メモを人物に紐付けられる
	•	Person Detail で過去の会話履歴が見られる
	•	Home または Recap で今日の接点と next action が見られる

16.2 デモ受け入れ条件
	•	seed graph を使って、同一人物に複数接点があるように見せられる
	•	1回の新規入力によって graph が更新される様子をデモできる
	•	「AIが人間関係の記憶をナレッジグラフにする」価値が伝わる

⸻

17. 実装優先順位

P0
	•	seed graph 作成
	•	People List
	•	Person Detail
	•	会話メモ入力
	•	LLM要約/抽出
	•	Graphiti-like update
	•	Neo4j 保存

P1
	•	Home / Recap
	•	next action 改善
	•	Graph debug view

P2
	•	音声入力
	•	メッセージ草案
	•	Organization 強化
