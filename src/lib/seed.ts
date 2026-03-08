import { runQuery } from "./neo4j";
import { initSchema } from "./graphiti";
import { nowISOJST } from "./date";

interface PersonSeed {
  person_id: string;
  full_name: string;
  company: string | null;
  title: string | null;
  notes: string | null;
}

interface EpisodeSeed {
  episode_id: string;
  timestamp: string;
  location: string | null;
  raw_text: string;
  summary: string;
  topics: string[];
  interests: string[];
  next_action: string;
}

const persons: PersonSeed[] = [
  { person_id: "p-1", full_name: "Yanlai XU", company: "Openclaw", title: "Industry Expert", notes: "AI-Native Agency track.Openclaw team.Skills: Product/PM, BizDev/GTM." },
  { person_id: "p-2", full_name: "Ayumu Matsui", company: null, title: null, notes: "AI Guidance for Physical Work track.Mainly does research and creates implementation plans. Also does implementation.Skills: SW, Product/PM, UX, Finance, BizDev, Ops." },
  { person_id: "p-3", full_name: "矢部竜季", company: null, title: null, notes: "AI-Native Agency track.Business perspective.Skills: AI/ML, SW." },
  { person_id: "p-4", full_name: "Guoliang Chen", company: null, title: "Engineer", notes: "AI-Native Hedge Fund track.Skills: SW." },
  { person_id: "p-5", full_name: "Ginhi Iwasaki", company: null, title: null, notes: "AI Guidance for Physical Work track.Skills: AI/ML, SW, Product/PM, Data, BizDev, Ops." },
  { person_id: "p-6", full_name: "Sambarta Ray Barman", company: null, title: "ML Engineer", notes: "AI-Native Hedge Fund track.Software/ML.Skills: AI/ML, SW." },
  { person_id: "p-7", full_name: "Justin Garcia", company: null, title: "Mobile Developer", notes: "Cursor for PM track.mobile developer + some backend.Skills: SW." },
  { person_id: "p-8", full_name: "Shohei Yukawa", company: null, title: "iOS Engineer / Designer", notes: "AI Guidance for Physical Work track.Smart glass SaaS for HVAC industry or AI-powered full-stack enterprise concept.Skills: AI/ML, SW, UX." },
  { person_id: "p-9", full_name: "Farhan Morshed", company: "Cognisor AI", title: "Founder", notes: "AI-Native Agency track.Cognisor AI: AI development and automation studio (Tokyo).LLM-based agents, conversational AI, voice-first AI tool development.Skills: AI/ML, SW, Product/PM, UX, BizDev." },
  { person_id: "p-10", full_name: "Naoto Nishida", company: null, title: null, notes: "AI Guidance for Physical Work track.Team:Asuma Yamada, Yuri Kurashima.Skills: AI/ML, SW, Product/PM, Data." },
  { person_id: "p-11", full_name: "Yuki Obata", company: null, title: "Engineer / CTO", notes: "Cursor for PM track.Team:Marii Komiya.Skills: Product/PM, BizDev, Ops." },
  { person_id: "p-12", full_name: "矢島陽樹", company: null, title: null, notes: "AI for Government track.Team:島田遼太郎,深田翔.Skills: AI/ML, SW, UX." },
  { person_id: "p-13", full_name: "元 志喜 / Jihee Won", company: null, title: null, notes: "AI for Government track.Any role.Skills: SW, Product/PM, UX, BizDev, Ops." },
  { person_id: "p-14", full_name: "Toshi Ichikawa", company: null, title: "Strategist", notes: "AI-Native Agency track.Engineering background.Strong in concept and strategy.Skills: Product/PM, UX, BizDev." },
  { person_id: "p-15", full_name: "島田遼太郎", company: null, title: null, notes: "Cursor for PM track.Team:矢島陽樹,深田翔.Skills: AI/ML, SW." },
  { person_id: "p-16", full_name: "Shimpei Kawakami", company: null, title: null, notes: "AI-Native Hedge Fund track.JavaScript (node.js, express.js, react).Skills: SW, Product/PM, Ops." },
  { person_id: "p-17", full_name: "山岸大翔", company: null, title: null, notes: "Stablecoin Financial Services track.Team:塚本一稀.Skills: SW." },
  { person_id: "p-18", full_name: "Ganga", company: null, title: null, notes: "AI Guidance for Physical Work track.Business person wanted.Skills: AI/ML, SW, Product/PM, UX, Data, HW." },
  { person_id: "p-19", full_name: "深田翔", company: null, title: null, notes: "Cursor for PM track.Team:島田遼太郎, 矢島陽樹.Skills: AI/ML, SW, Product/PM, Data." },
  { person_id: "p-20", full_name: "Ivan Abundis", company: null, title: "Builder / Developer", notes: "AI for Government track.Skills: AI/ML, SW, Data." },
  { person_id: "p-21", full_name: "Jagreet Dasgupta", company: null, title: null, notes: "Cursor for PM track.Skills: AI/ML, SW, Product/PM." },
  { person_id: "p-22", full_name: "石田アレックス", company: "JumonAI Inc.", title: "Designer / CEO", notes: "AI-Native Agency / Cursor for PM track.JumonAI: AI-powered growth marketing, SEO, PPC.UI designer / front-end developer.Team: Sasha.Skills: AI/ML, Product/PM, Data, BizDev, Ops." },
  { person_id: "p-23", full_name: "渡邊真司郎", company: null, title: null, notes: "AI Guidance for Physical Work track.Skills: AI/ML, SW." },
  { person_id: "p-24", full_name: "杜文禹 / Arthur Du", company: null, title: null, notes: "Stablecoin Financial Services track.Backend and blockchain developers.Skills: Product/PM, UX, BizDev, Ops." },
  { person_id: "p-25", full_name: "Keith Mander", company: null, title: null, notes: "Cursor for PM track.Ex-Google, ex-Facebook.Founder of Yuca.Built everything with vibe-coding.Looking for PM expertise.Skills: Product/PM, Ops." },
  { person_id: "p-26", full_name: "Zixin (Lucy) Zhou", company: null, title: null, notes: "Stablecoin Financial Services track.Team:CHO SECHIN, Eric Li, Koki.Skills: Product/PM, BizDev, Ops." },
  { person_id: "p-27", full_name: "Tuba", company: null, title: "Tech", notes: "AI Guidance for Physical Work track.Team:Yuki Hotsumi.Skills: Product/PM, UX, Data, BizDev, Ops." },
  { person_id: "p-28", full_name: "Satoshi Suzuki", company: null, title: null, notes: "AI-Native Agency track.Individual participant.Skills: AI/ML, SW, Product/PM, UX." },
  { person_id: "p-29", full_name: "Jack Yasui", company: null, title: null, notes: "AI-Native Agency track.Skills: AI/ML, SW, Product/PM, UX, Data, BizDev." },
  { person_id: "p-30", full_name: "Lilit Grigorian", company: null, title: "Software Engineer", notes: "AI-Native Agency track.Team:Giacomo Bottoli.Technical / SW engineering background.Skills: Product/PM, UX." },
  { person_id: "p-31", full_name: "Sumina Koiso", company: null, title: null, notes: "AI Guidance for Physical Work track.Team:Katsunori Takahashi.Development.Skills: BizDev, Ops." },
  { person_id: "p-32", full_name: "Kazuhiro Takami", company: null, title: "FDE", notes: "AI-Native Hedge Fund track.Team:Takumi Hara.Skills: AI/ML, SW, Product/PM, Finance/Quant, Ops, HW." },
  { person_id: "p-33", full_name: "Ishaq Ibrahim", company: null, title: null, notes: "AI Guidance for Physical Work track.Business/Marketing.Skills: AI/ML, SW, HW." },
  { person_id: "p-34", full_name: "Samantha Wutuh", company: null, title: "Product / Strategy", notes: "AI Guidance for Physical Work track.Skills: Product/PM, BizDev." },
  { person_id: "p-35", full_name: "kyosuke", company: null, title: null, notes: "Cursor for PM track.Skills: UX." },
  { person_id: "p-36", full_name: "Kota Mizobuchi", company: null, title: null, notes: "AI-Native Agency track.Skills: AI/ML, SW, UX, BizDev." },
  { person_id: "p-37", full_name: "栗田虎太朗", company: null, title: null, notes: "AI-Native Hedge Fund track.Team:中能真之介,鈴木佑.Skills: AI/ML, SW, Product/PM." },
  { person_id: "p-38", full_name: "中能真之介", company: null, title: null, notes: "AI Guidance for Physical Work track.Team:栗田虎太朗,鈴木佑.Skills: AI/ML, Product/PM, BizDev." },
  { person_id: "p-39", full_name: "Kangying Li", company: null, title: null, notes: "AI-Native Agency track.Team:Haruka Abe.Skills: AI/ML." },
  { person_id: "p-40", full_name: "Marii Komiya", company: null, title: null, notes: "Cursor for PM track.Team:Yuki Obata.Skills: Product/PM, Data, Ops." },
  { person_id: "p-41", full_name: "Sha, Toshimitsu", company: null, title: null, notes: "AI for Government track.Skills: SW." },
  { person_id: "p-42", full_name: "Daisuke Kuriyama", company: null, title: "Engineer / BizDev", notes: "AI-Native Agency track.BreakAI (generative AI platform) founder.LLMonster, Herit developer.Skills: AI/ML, SW, Product/PM, BizDev, HW." },
  { person_id: "p-43", full_name: "Satoru HANADA", company: null, title: null, notes: "Cursor for PM track.Machine Learning.Skills: SW." },
  { person_id: "p-44", full_name: "Yuichi Sakano", company: "dairii", title: "Founder / CEO", notes: "AI-Native Agency track.dairii (Dairii Inc.): AI SaaS for insurance agency operations, 24/7 support.Funded by DNX Ventures.INSEAD MBA.Skills: AI/ML, SW, Product/PM, BizDev, Ops." },
  { person_id: "p-45", full_name: "鈴木佑", company: null, title: null, notes: "AI-Native Agency track.Team:栗田虎太朗,中能真之介.Skills: SW." },
  { person_id: "p-46", full_name: "Riko Yoshiura", company: null, title: null, notes: "AI-Native Agency track.Minerva University.Nonprofit Clarico representative.Skills: SW, Product/PM, UX." },
  { person_id: "p-47", full_name: "ハラタクミ", company: null, title: null, notes: "Cursor for PM track.Team:Takami Kazuhiro.Business side.Skills: SW, Product/PM." },
  { person_id: "p-48", full_name: "Mungunshagai", company: null, title: "Developer", notes: "AI Guidance for Physical Work track.front/back development.Skills: SW." },
  { person_id: "p-49", full_name: "Ryan Kaminsky", company: null, title: null, notes: "Cursor for PM track.Anything.Skills: SW, Product/PM, UX, Data, BizDev." },
  { person_id: "p-50", full_name: "浅野峻汰", company: null, title: null, notes: "Cursor for PM track.Skills: AI/ML." },
  { person_id: "p-51", full_name: "Diego Limo", company: "Wispr Flow", title: "UGC Creator", notes: "AI for Government track.Temple University Japan (International Business).Skills: BizDev." },
  { person_id: "p-52", full_name: "Nozue Kaoru", company: null, title: "Product Designer", notes: "AI-Native Agency track.Product Design, Growth Design.Skills: AI/ML, Product/PM, Data." },
  { person_id: "p-53", full_name: "Sota Kobayashi", company: null, title: null, notes: "AI-Native Agency track.Team:Koji Itano, Sam Lo.Skills: SW." },
  { person_id: "p-54", full_name: "Azamat Erkinov", company: null, title: null, notes: "Cursor for PM track.Skills: AI/ML, UX." },
  { person_id: "p-55", full_name: "Kotaro Shobayashi", company: null, title: null, notes: "AI Guidance for Physical Work track.Skills: SW, Product/PM, BizDev, HW." },
  { person_id: "p-56", full_name: "Kiho Katsukawa", company: null, title: null, notes: "AI-Native Agency track.Skills: SW." },
  { person_id: "p-57", full_name: "Brilliant Aksan", company: null, title: null, notes: "AI for Government track.Team:Yoshi Sato, Diego Limo.Skills: SW, Product/PM, UX." },
  { person_id: "p-58", full_name: "Nazym", company: null, title: null, notes: "AI-Native Agency track.Individual participant.Skills: AI/ML, SW, UX, Data." },
  { person_id: "p-59", full_name: "井上隆三", company: null, title: "AI Engineer / Agent Ops", notes: "AI-Native Agency track.Product/UX.Skills: Product/PM, BizDev, Ops." },
  { person_id: "p-60", full_name: "Yoshiyuki Motohara", company: null, title: "GTM Engineer", notes: "AI-Native Agency track.BizDev, Finance.Skills: AI/ML, Product/PM, UX." },
  { person_id: "p-61", full_name: "Kota Shimizu", company: null, title: "Designer", notes: "AI for Government track.Team:@r1cA18.Designer, English Speaker.Skills: AI/ML, SW." },
  { person_id: "p-62", full_name: "Teppei Deguchi", company: null, title: "Engineer", notes: "AI-Native Agency track.Skills: BizDev." },
  { person_id: "p-63", full_name: "遠藤史野", company: null, title: null, notes: "AI Guidance for Physical Work track.Skills: AI/ML, SW." },
  { person_id: "p-64", full_name: "藤瀬太翼", company: null, title: null, notes: "AI-Native Agency track.Skills: SW, Product/PM." },
  { person_id: "p-65", full_name: "Koki Sonoda", company: null, title: "AI Engineer / Marketer", notes: "AI Guidance for Physical Work track.Skills: SW, Product/PM, UX, BizDev." },
  { person_id: "p-66", full_name: "Ai Kosuke", company: null, title: "Developer", notes: "AI-Native Agency track.Team:AK.Skills: AI/ML, SW, Product/PM, UX." },
  { person_id: "p-67", full_name: "Koki Ueno", company: null, title: null, notes: "AI-Native Agency track.Team:Yuma Katsuno.Anything.Skills: SW, UX." },
  { person_id: "p-68", full_name: "Yuma Katsuno", company: null, title: null, notes: "AI-Native Agency track.Team:Koki Ueno.Anything.Skills: SW, Data." },
  { person_id: "p-69", full_name: "Weiqi", company: null, title: null, notes: "AI-Native Agency track.Skills: AI/ML, SW, Product/PM, BizDev, HW." },
  { person_id: "p-70", full_name: "Shinji Yamashita", company: null, title: "Designer / Engineer", notes: "AI-Native Agency track.Skills: SW, Product/PM." },
  { person_id: "p-71", full_name: "Taiki Nakamura", company: null, title: null, notes: "Cursor for PM track.Team:Yuki Murakami, Charles Genki Shimokura.Skills: AI/ML, SW, Product/PM, Data, Finance, BizDev, Ops, HW." },
  { person_id: "p-72", full_name: "Kotaro Ueda", company: null, title: null, notes: "AI-Native Agency track.Skills: SW." },
  { person_id: "p-73", full_name: "Sekai Kanamori", company: null, title: null, notes: "AI-Native Hedge Fund track.Individual participant.Skills: AI/ML, SW, UX, Data, Finance." },
  { person_id: "p-74", full_name: "森宥順", company: "Sophia University", title: null, notes: "AI for Government / AI-Native Agency track.Team:丹沢朋貴,髙橋博経.Skills: AI/ML, Data." },
  { person_id: "p-75", full_name: "Yoshihiro", company: null, title: null, notes: "AI-Native Agency track.Skills: AI/ML, Data, BizDev." },
  { person_id: "p-76", full_name: "Van Nguyen", company: null, title: null, notes: "AI for Government track.Open to mentorship and feedback.Skills: Product/PM." },
  { person_id: "p-77", full_name: "霜倉チャールズ元気", company: null, title: null, notes: "Cursor for PM track.Skills: SW, Product/PM, UX, Data, BizDev, Ops, Policy." },
  { person_id: "p-78", full_name: "Yuki Murakami", company: null, title: "Designer", notes: "Cursor for PM track.Team:Taiki Nakamura, Charles Genki Shimokura.Skills: AI/ML." },
  { person_id: "p-79", full_name: "遠藤 祐介 / Yusuke Endo", company: null, title: null, notes: "AI for Government track.Skills: AI/ML, SW, Product/PM, UX, BizDev." },
  { person_id: "p-80", full_name: "Nivya", company: null, title: null, notes: "Cursor for PM track.Product dev and business management.Skills: Product/PM, Data, BizDev." },
  { person_id: "p-81", full_name: "山口 遼", company: null, title: null, notes: "Cursor for PM track.Team:Kota Shimizu.Skills: SW, UX." },
  { person_id: "p-82", full_name: "深野夏生 / Natsuki Fukano", company: null, title: null, notes: "AI-Native Agency track.Anything.Skills: AI/ML, Data." },
  { person_id: "p-83", full_name: "Sora Uetake", company: null, title: null, notes: "AI-Native Agency track.Skills: Product/PM, Ops, HW." },
  { person_id: "p-84", full_name: "Kyosuke Ishibashi", company: null, title: "Software Engineer", notes: "AI Guidance for Physical Work track.Skills: HW." },
  { person_id: "p-85", full_name: "Shogo Yoshizaki", company: null, title: null, notes: "AI for Government track.Team:Koki Matsushima, Kento Okawa.Skills: AI/ML, Data." },
  { person_id: "p-86", full_name: "Takaya Okamoto", company: "Datusuka", title: null, notes: "Cursor for PM track.Team:Shogo Takada.Skills: AI/ML, SW, Product/PM, UX." },
  { person_id: "p-87", full_name: "Aidana Mustafina", company: null, title: "Student", notes: "Cursor for PM track.Product Manager, UX, Software Development.Skills: Product/PM, UX, BizDev." },
  { person_id: "p-88", full_name: "Altair Adilkhan", company: null, title: "Student / Full Stack Developer", notes: "AI Guidance for Physical Work track.Skills: Product/PM, UX, BizDev." },
  { person_id: "p-89", full_name: "林田航", company: "Keio University", title: null, notes: "Cursor for PM track.Skills: SW, BizDev." },
  { person_id: "p-90", full_name: "Sam", company: null, title: "Engineer / Marketer", notes: "Stablecoin Financial Services track.Skills: AI/ML, SW, UX, HW." },
  { person_id: "p-91", full_name: "Gaku Noguchi", company: "Teleport inc.", title: "Designer", notes: "Cursor for PM track.From Yokohama, living in Itoshima.Kyushu University 21st Century Program.Researches graphic/UI/UX design and human augmentation with AI and IoT.Teleport: Generative AI collaboration platform.Skills: UX, Ops." },
  { person_id: "p-92", full_name: "Take", company: "Concent", title: "Engineer / PM", notes: "Cursor for PM track.Concent: A company specializing in service design, UX design, and information architecture.Skills: UX." },
  { person_id: "p-93", full_name: "Tomoyasu Hirano", company: "Teleport inc.", title: null, notes: "Cursor for PM track.Team:Queenie Wu, Gaku Noguchi, Tsubasa Kawakami.Skills: AI/ML, UX." },
  { person_id: "p-94", full_name: "Eitaro", company: "TemmaTech", title: null, notes: "Cursor for PM track.Skills: SW, Product/PM, UX." },
  { person_id: "p-95", full_name: "Jack Vinijtrongjit", company: "Saakuru Labs / Hyperbond Studio", title: "CEO", notes: "AI-Native Agency track.Saakuru Labs CEO.20+ years of enterprise SW development experience.Hyperbond Studio: Singapore-based, AI-driven gaming/interactive experiences.Call Me Sensei (language learning AI).Skills: AI/ML, SW, Product/PM, UX, Data." },
  { person_id: "p-96", full_name: "高野拓真", company: null, title: null, notes: "AI for Government track.Skills: SW." },
  { person_id: "p-97", full_name: "Keita Yasui", company: null, title: "UX Designer", notes: "AI Guidance for Physical Work track.Team:Koji Itano.Skills: UX." },
  { person_id: "p-98", full_name: "鈴木亜門 / Amon Suzuki", company: "Keio University", title: null, notes: "AI Guidance for Physical Work track.Skills: AI/ML." },
  { person_id: "p-99", full_name: "Tsubasa Kawakami", company: "Teleport", title: null, notes: "Cursor for PM track.Team:Gaku Noguchi, Queenie Wu, Tomoyasu Hirano.Skills: UX." },
  { person_id: "p-100", full_name: "J. Mario Meissner", company: "Indeed Japan", title: "ML Engineer", notes: "AI Guidance for Physical Work track.University of Tokyo LLM research.Published at ACL/EMNLP.Skills: AI/ML, SW." },
  { person_id: "p-101", full_name: "Ashley Peters", company: "Hyperbond Studio", title: "Content Strategy Lead", notes: "AI-Native Agency track.Team:Shawn Tan, Jack Vinijtrongjit.Skills: UX." },
  { person_id: "p-102", full_name: "Shawn Tan", company: "Hyperbond Studio", title: "Co-founder / CEO", notes: "AI-Native Agency track.Hyperbond Studio: AI-driven gaming/interactive.Raised $500K seed from NLS Ventures and others.Skills: Product/PM, Finance, BizDev, Ops, Policy." },
  { person_id: "p-103", full_name: "Yutaro Kido", company: "dairii", title: null, notes: "AI-Native Agency track.Team:Yuichi Sakano.Skills: SW, Product/PM." },
  { person_id: "p-104", full_name: "Akihiko Shimoyama", company: "Senjin Holdings", title: "CEO", notes: "AI-Native Agency track.Senjin Holdings: Marketing, art, and regional revitalization.Founded CoinOtaku (sold for 600M yen).University of Tokyo BA, Tokyo University of the Arts MA.Global Shapers Tokyo Hub representative.Skills: Product/PM, UX, BizDev." },
  { person_id: "p-105", full_name: "Queenie Wu", company: "IOSG Ventures", title: "Partner", notes: "Cursor for PM track.Former head of imToken investment division (invested in Polkadot, Nervos, Conflux, etc.).Current IOSG Ventures partner.Skills: Product/PM, BizDev." },
  { person_id: "p-106", full_name: "Hirotsune Takahashi", company: "Sophia University", title: null, notes: "AI-Native Agency track.Team:Tomoki Tanzawa, Yujun Mori.Skills: SW, Product/PM, BizDev." },
  { person_id: "p-107", full_name: "丹沢朋貴", company: "Sophia University", title: null, notes: "AI-Native Agency track.Team:Hirotsune Takahashi, Yujun Mori.Skills: AI/ML, SW, UX, Data." },
  { person_id: "p-108", full_name: "Subaru Kawami", company: "Tsinghua University", title: null, notes: "AI for Government track.Skills: BizDev, Ops, Policy, HW." },
  { person_id: "p-109", full_name: "Przemyslaw", company: "Indeed", title: null, notes: "AI Guidance for Physical Work track.University of Tokyo NLP/LLM research.Former SonyAI, LeapMind.Skills: AI/ML, SW, Product/PM." },
  { person_id: "p-110", full_name: "Padmanabh", company: null, title: "Freelance", notes: "AI-Native Agency track.Deeptech / ML / Hardware / Business.Skills: AI/ML, SW, Product/PM, UX." },
];

const episodes: (EpisodeSeed & { personIds: string[] })[] = [
  {
    episode_id: "ep-1",
    timestamp: "2026-03-04T10:30",
    location: "C0MPILED Hackathon - Team Building",
    raw_text: "Talked with Nishida during the hackathon team building. Has experience in AI/ML engineering and product development, also strong in data analytics. Asuma Yamada and Yuanfan Wang also joined, so we decided to participate as a team of 4 in the AI-Native Agency track.",
    summary: "Formed a team with Nishida (AI/ML engineer). Yamada and Wang joined, making a 4-person team for the AI-Native Agency track.",
    topics: ["AI-Native Agency", "Team Building"],
    interests: ["AI/ML Engineering", "Data Analytics"],
    next_action: "Create team Slack channel and decide on tech stack",
    personIds: ["p-10"],
  },
  {
    episode_id: "ep-2",
    timestamp: "2026-03-04T14:00",
    location: "C0MPILED Hackathon - Lunch Break",
    raw_text: "Had lunch with Yuichi Sakano. He's working with Yutaro Kido on an AI-Native Insurance Agency. CEO of a startup called dairii, INSEAD MBA holder. Building a product that automates insurance industry phone, messaging, and workflow with AI.",
    summary: "Lunch with Sakano (dairii CEO, INSEAD MBA). Building AI-Native Insurance Agency. AI automation for insurance operations.",
    topics: ["Insurance AI", "Agency Automation"],
    interests: ["Insurance Automation", "Domain-Specific AI"],
    next_action: "Ask Sakano for a demo of the Insurance Agency",
    personIds: ["p-44", "p-103"],
  },
  {
    episode_id: "ep-3",
    timestamp: "2026-03-05T18:00",
    location: "C0MPILED Hackathon - Networking Party",
    raw_text: "Met Jack Vinijtrongjit and Shawn Tan at the networking party. They run Hyperbond Studio, a Singapore-based company building AI-driven gaming and interactive experiences. Their language learning AI app Call Me Sensei is interesting. Jack is also CEO of Saakuru Labs.",
    summary: "Talked with Jack (Saakuru Labs CEO) and Shawn (Hyperbond Studio co-founder). AI-driven gaming/interactive experiences. Call Me Sensei language learning AI.",
    topics: ["AI Gaming", "Language Learning AI", "Hyperbond Studio"],
    interests: ["Interactive AI", "Language Learning"],
    next_action: "Try Call Me Sensei and send feedback",
    personIds: ["p-95", "p-102"],
  },
  {
    episode_id: "ep-4",
    timestamp: "2026-03-07T15:00",
    location: "C0MPILED Hackathon - Workspace",
    raw_text: "Talked with Akihiko Shimoyama. CEO of Senjin Holdings. Previously founded CoinOtaku, a crypto media company, and sold it for 600M yen. University of Tokyo graduate and also serves as representative of Global Shapers Tokyo Hub. Building businesses at the intersection of marketing, art, and regional revitalization.",
    summary: "Talked with Shimoyama (Senjin Holdings CEO). Founded CoinOtaku, sold for 600M yen. UTokyo grad, Global Shapers Tokyo Hub representative. Marketing x Art x Regional revitalization.",
    topics: ["Startups", "Crypto", "Regional Revitalization"],
    interests: ["Marketing", "Art", "Entrepreneurship"],
    next_action: "Follow up on Senjin Holdings initiatives in detail",
    personIds: ["p-104"],
  },
  {
    episode_id: "ep-5",
    timestamp: "2026-03-08T09:00",
    location: "C0MPILED Hackathon - Final Day Morning",
    raw_text: "Talked with Queenie Wu on the final day morning. Former head of investment at imToken, invested in Polkadot, Nervos, Conflux, etc. Currently a partner at IOSG Ventures. Participating as a team with Gaku Noguchi and Tomoyasu Hirano from Teleport inc.",
    summary: "Talked with Queenie Wu (IOSG Ventures partner, former imToken investment head). Extensive Web3/crypto investment track record. Participating with the Teleport team.",
    topics: ["Web3 Investment", "Crypto", "VC"],
    interests: ["Blockchain Investment", "Web3 Ecosystem"],
    next_action: "Ask Queenie about a product pitch opportunity",
    personIds: ["p-105", "p-91", "p-93"],
  },
];

let _seedPromise: Promise<void> | null = null;

export function seedDatabase(): Promise<void> {
  if (!_seedPromise) {
    _seedPromise = _doSeed();
  }
  return _seedPromise;
}

async function _doSeed() {
  await initSchema();

  // Check if already seeded
  const existing = await runQuery<{ c: number }>(
    "MATCH (p:Person) RETURN COUNT(p) AS c"
  );
  if (existing[0]?.c > 0) {
    return;
  }

  const now = nowISOJST();

  // Create all Person nodes in batch
  await runQuery(
    `UNWIND $persons AS p
     CREATE (n:Person {
       person_id: p.person_id,
       full_name: p.full_name,
       company: p.company,
       title: p.title,
       notes: p.notes,
       created_at: $now
     })`,
    { persons, now }
  );

  // Create Organizations and WORKS_FOR relationships
  const orgs = persons.filter((p) => p.company);
  for (const p of orgs) {
    await runQuery(
      `MERGE (o:Organization {name: $company})
       ON CREATE SET o.org_id = $orgId
       WITH o
       MATCH (person:Person {person_id: $personId})
       MERGE (person)-[:WORKS_FOR]->(o)`,
      { company: p.company, orgId: `org-${p.person_id}`, personId: p.person_id }
    );
  }

  // Create Episodes with Topics, Actions, and Person links
  for (const ep of episodes) {
    // Create Episode
    await runQuery(
      `CREATE (e:Episode {
        episode_id: $episodeId,
        timestamp: $timestamp,
        location: $location,
        raw_text: $rawText,
        summary: $summary,
        created_at: $now
      })`,
      {
        episodeId: ep.episode_id,
        timestamp: ep.timestamp,
        location: ep.location,
        rawText: ep.raw_text,
        summary: ep.summary,
        now,
      }
    );

    // Link Persons
    for (const pid of ep.personIds) {
      await runQuery(
        `MATCH (p:Person {person_id: $personId})
         MATCH (e:Episode {episode_id: $episodeId})
         CREATE (p)-[:PARTICIPATED_IN]->(e)`,
        { personId: pid, episodeId: ep.episode_id }
      );
    }

    // Create/Merge Topics and link to Episode
    for (const topicLabel of ep.topics) {
      await runQuery(
        `MERGE (t:Topic {label: $label})
         ON CREATE SET t.topic_id = $topicId
         WITH t
         MATCH (e:Episode {episode_id: $episodeId})
         CREATE (e)-[:ABOUT]->(t)`,
        { label: topicLabel, topicId: `topic-${ep.episode_id}-${topicLabel}`, episodeId: ep.episode_id }
      );
    }

    // Create/Merge Interest Topics and link INTERESTED_IN from persons
    for (const interest of ep.interests) {
      for (const pid of ep.personIds) {
        await runQuery(
          `MERGE (t:Topic {label: $label})
           ON CREATE SET t.topic_id = $topicId
           WITH t
           MATCH (p:Person {person_id: $personId})
           MERGE (p)-[:INTERESTED_IN]->(t)`,
          { label: interest, topicId: `interest-${ep.episode_id}-${interest}`, personId: pid }
        );
      }
    }

    // Create FollowUpAction
    if (ep.next_action) {
      const actionId = `action-${ep.episode_id}`;
      await runQuery(
        `CREATE (a:FollowUpAction {
          action_id: $actionId,
          text: $text,
          status: 'pending',
          created_at: $now
        })
        WITH a
        MATCH (e:Episode {episode_id: $episodeId})
        CREATE (e)-[:HAS_ACTION]->(a)`,
        { actionId, text: ep.next_action, now, episodeId: ep.episode_id }
      );

      // Link persons to action
      for (const pid of ep.personIds) {
        await runQuery(
          `MATCH (p:Person {person_id: $personId})
           MATCH (a:FollowUpAction {action_id: $actionId})
           CREATE (p)-[:FOLLOW_UP]->(a)`,
          { personId: pid, actionId }
        );
      }
    }
  }
}

export async function clearAndReseed() {
  _seedPromise = null;
  await runQuery("MATCH (n) DETACH DELETE n");
  await seedDatabase();
}
