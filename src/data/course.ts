import type { Module } from "../types";

export const modules: Module[] = [
  {
    id: "physics-physiology",
    title: "Fisica e Fisiologia dell'Immersione",
    emoji: "🌊",
    summary: "Come si comportano la pressione, i gas e il tuo corpo sott'acqua.",
    lessons: [
      {
        id: "pressure",
        title: "La Pressione Sott'acqua",
        paragraphs: [
          "In superficie sei sottoposto a 1 atmosfera (atm) di pressione dovuta all'aria sopra di te. L'acqua è molto più densa dell'aria, quindi la pressione aumenta rapidamente quando scendi: ogni 10 metri di acqua di mare aggiungono un'altra atmosfera intera.",
          "A 10m sei sottoposto a 2 atm, a 20m a 3 atm, e così via. Questo è importante perché il volume del gas e la pressione sono inversamente proporzionali (Legge di Boyle) — quando la pressione aumenta, il gas si comprime in un volume minore, e quando la pressione diminuisce in risalita, si espande di nuovo.",
        ],
      },
      {
        id: "equalizing",
        title: "Spazi Aerei e Compensazione",
        paragraphs: [
          "Il tuo corpo ha spazi pieni d'aria — orecchie, seni paranasali e la maschera che indossi — che si comprimono quando la pressione aumenta con la profondità. Se non compensi, questo può causare dolore o lesioni (uno 'schiacciamento').",
          "Compensa presto e spesso durante la discesa, prima di sentire pressione o dolore: pizzica il naso e soffia delicatamente, deglutisci o muovi la mascella. Non forzare mai, e non immergerti mai con un raffreddore o i seni paranasali bloccati.",
        ],
      },
      {
        id: "nitrogen",
        title: "Azoto e Malattia da Decompressione",
        paragraphs: [
          "L'aria che respiri è composta per circa il 78% da azoto. Sotto pressione, il tuo corpo assorbe più azoto di quanto faccia in superficie, dissolvendolo nei tessuti e nel sangue.",
          "Se risali troppo velocemente, l'azoto disciolto può formare bolle nel tuo corpo — questa è la malattia da decompressione. Risalire lentamente e rispettare i limiti di non decompressione dà all'azoto il tempo di uscire dal corpo in sicurezza attraverso la normale respirazione.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Circa a quanta pressione sei sottoposto a 10 metri di profondità in acqua di mare?",
        options: ["1 atm", "2 atm", "3 atm", "4 atm"],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Perché i subacquei devono compensare orecchie e maschera durante la discesa?",
        options: [
          "Per cercare il compagno",
          "Gli spazi aerei si comprimono quando la pressione aumenta con la profondità",
          "Per eliminare la condensa",
          "In realtà non è necessario",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Quale gas, assorbito sotto pressione, può causare la malattia da decompressione se un subacqueo risale troppo velocemente?",
        options: ["Ossigeno", "Anidride carbonica", "Azoto", "Elio"],
        correctIndex: 2,
      },
      {
        id: "q4",
        question: "Legge di Boyle: quando la pressione su un gas aumenta, il suo volume...",
        options: ["Aumenta", "Diminuisce", "Rimane invariato", "Diventa liquido"],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "La causa più comune di un trauma da sovradistensione polmonare è:",
        options: [
          "Respirare troppo velocemente",
          "Trattenere il respiro durante la risalita",
          "Immergersi in acqua fredda",
          "Usare troppo peso",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "equipment",
    title: "Attrezzatura Subacquea",
    emoji: "🤿",
    summary: "La tua attrezzatura, a cosa serve e come controllarla.",
    lessons: [
      {
        id: "bcd-weights",
        title: "Gav e Sistemi di Zavorra",
        paragraphs: [
          "Il tuo Gav (giubbetto ad assetto variabile) è un gilet gonfiabile che ti permette di regolare l'assetto aggiungendo o rilasciando aria — controllo fine sott'acqua, galleggiamento positivo in superficie.",
          "I pesi compensano la galleggiabilità del corpo, della muta e dell'attrezzatura, così puoi scendere e mantenere l'assetto neutro. La zavorra è personale — troppo poca e non riesci a scendere o a restare in profondità; troppa e farai fatica con l'assetto e sprecherai aria.",
        ],
      },
      {
        id: "regulator",
        title: "Erogatore e Riserva d'Aria",
        paragraphs: [
          "Il primo stadio del tuo erogatore riduce l'alta pressione della bombola a una pressione intermedia più sicura. Il secondo stadio (il boccaglio) ti fornisce aria a richiesta, adattata alla pressione ambiente in modo che respirare risulti naturale.",
          "La maggior parte degli erogatori include un secondo stadio alternativo ('octopus') per condividere l'aria con un compagno in caso di emergenza, e un manometro (SPG) così sai sempre quanta aria ti rimane.",
        ],
      },
      {
        id: "exposure",
        title: "Maschera, Pinne e Protezione dall'Esposizione",
        paragraphs: [
          "Una maschera ben aderente, pinne adatte alle condizioni e la muta giusta (umida, semi-stagna o stagna) completano il tuo equipaggiamento di base. Una muta umida funziona intrappolando un sottile strato d'acqua che il corpo riscalda — la vestibilità conta più dello spessore da solo.",
          "Prima di ogni immersione, esegui un controllo di sicurezza completo con il tuo compagno: Gav, pesi, sganci, aria e okay finale (spesso ricordato con l'acronimo 'BWRAF').",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Cosa significa BCD (Gav)?",
        options: [
          "Dispositivo Compresso di Base",
          "Dispositivo di Controllo dell'Assetto",
          "Profondità di Controllo del Respiro",
          "Subacqueo Compresso di Riserva",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Qual è il compito principale del primo stadio dell'erogatore?",
        options: [
          "Fornire aria direttamente alla bocca",
          "Ridurre la pressione della bombola a una pressione intermedia più sicura",
          "Monitorare l'aria rimanente",
          "Gonfiare il Gav",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Cosa dovreste fare tu e il tuo compagno prima di ogni immersione?",
        options: [
          "Entrare subito in acqua per risparmiare tempo",
          "Un controllo di sicurezza completo reciproco dell'attrezzatura",
          "Controllare solo la propria attrezzatura",
          "Controllare solo la pressione dell'aria",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "Come fa la muta umida a tenerti al caldo?",
        options: [
          "Ti mantiene completamente asciutto",
          "Riscalda l'acqua elettricamente",
          "Intrappola un sottile strato d'acqua che il corpo riscalda",
          "Non fornisce alcun calore",
        ],
        correctIndex: 2,
      },
      {
        id: "q5",
        question: "Cosa ti indica quanta aria rimane nella bombola?",
        options: ["La lettura della profondità del computer subacqueo", "Il manometro (SPG)", "Il frustino di gonfiaggio del Gav", "La tua bussola"],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "dive-planning",
    title: "Pianificazione dell'Immersione e Tabelle",
    emoji: "📋",
    summary: "Limiti di non decompressione, tabelle, computer subacquei e immersioni ripetitive.",
    lessons: [
      {
        id: "ndl",
        title: "Limiti di Non Decompressione",
        paragraphs: [
          "Il limite di non decompressione (NDL) è il tempo massimo che puoi trascorrere a una determinata profondità potendo comunque risalire direttamente in superficie (con una sosta di sicurezza) senza soste di decompressione obbligatorie.",
          "Le immersioni più profonde hanno NDL più brevi, perché il corpo assorbe l'azoto più velocemente a pressioni maggiori. Rimanere entro il proprio NDL, monitorato tramite tabella o computer subacqueo, è fondamentale per evitare la malattia da decompressione.",
        ],
      },
      {
        id: "tables-computers",
        title: "Uso delle Tabelle e dei Computer Subacquei",
        paragraphs: [
          "Le tabelle di immersione permettono di pianificare a mano il tempo di fondo e gli intervalli di superficie necessari, in base alla profondità e al tempo previsti. I computer subacquei effettuano lo stesso calcolo in modo continuo e in tempo reale, adattandosi mentre profondità e tempo reali cambiano.",
          "Qualunque strumento tu usi, pianifica sempre prima di immergerti e immergiti sempre in modo conservativo — termina l'immersione con un margine nel limite di non decompressione, non esattamente al suo limite.",
        ],
      },
      {
        id: "repetitive",
        title: "Immersioni Ripetitive e Intervalli di Superficie",
        paragraphs: [
          "L'azoto non lascia completamente il corpo nel momento in cui riemergi — rimane un po' di 'azoto residuo'. L'intervallo di superficie è il tempo tra due immersioni che permette a questo azoto in eccesso di essere eliminato prima dell'immersione successiva.",
          "A causa di questo azoto residuo, le immersioni ripetitive andrebbero generalmente pianificate partendo dalla più profonda, per poi procedere verso profondità via via minori, con adeguati intervalli di superficie tra l'una e l'altra.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Cos'è un 'limite di non decompressione'?",
        options: [
          "La profondità massima per cui sei certificato",
          "Il tempo massimo a una profondità prima che siano richieste soste di decompressione",
          "La quantità di aria rimasta nella bombola",
          "Per quanto tempo puoi trattenere il respiro",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Rispetto alle immersioni meno profonde, le immersioni più profonde permettono generalmente:",
        options: ["Più tempo di fondo", "Meno tempo di fondo", "Lo stesso tempo di fondo", "Tempo di fondo illimitato"],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Cos'è una 'sosta di sicurezza'?",
        options: [
          "Una sosta obbligatoria per controllare l'attrezzatura del compagno",
          "Una sosta precauzionale, tipicamente di 3-5 minuti intorno ai 5m",
          "Una sosta necessaria solo nelle immersioni notturne",
          "La stessa cosa di una sosta di decompressione",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "Un intervallo di superficie serve principalmente a dare al corpo il tempo di:",
        options: [
          "Riscaldarsi di nuovo",
          "Eliminare l'azoto residuo dall'immersione precedente",
          "Ricaricare la bombola",
          "Riposare le gambe",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "Quando pianifichi più immersioni in un giorno, dovresti generalmente pianificare:",
        options: [
          "Prima l'immersione meno profonda, poi via via più profonde",
          "Prima l'immersione più profonda, poi via via meno profonde",
          "L'ordine di profondità non conta",
          "Sempre la stessa profondità ogni volta",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "underwater-skills",
    title: "Abilità Subacquee e Assetto",
    emoji: "🧜",
    summary: "Controllo dell'assetto, abilità con la maschera e risalite/discese sicure.",
    lessons: [
      {
        id: "buoyancy",
        title: "Controllo dell'Assetto",
        paragraphs: [
          "Un buon controllo dell'assetto è l'abilità fondamentale dell'immersione — protegge la barriera corallina, fa risparmiare aria e ti mantiene a tuo agio. Usa il Gav per le regolazioni grossolane e la respirazione per quelle fini (inspira per salire leggermente, espira per scendere leggermente).",
          "Un modo rapido per controllare la zavorra: in superficie, con il Gav vuoto e trattenendo un respiro normale, dovresti galleggiare più o meno all'altezza degli occhi. Se galleggi troppo alto significa che sei sovrappesato; se affondi significa che sei sottopesato.",
        ],
      },
      {
        id: "mask-reg-skills",
        title: "Abilità con Maschera ed Erogatore",
        paragraphs: [
          "Svuotamento della maschera allagata: inclina leggermente la testa all'indietro, premi la parte superiore della montatura della maschera contro la fronte ed espira in modo costante dal naso per spingere l'acqua fuori dal bordo inferiore.",
          "Recupero dell'erogatore: se il secondo stadio esce dalla bocca, mantieni la calma, muovi un braccio all'indietro per trovare il tubo, e svuotalo brevemente col pulsante di spurgo oppure liberalo espirando prima di tornare a respirare normalmente.",
        ],
      },
      {
        id: "ascents-descents",
        title: "Discese e Risalite",
        paragraphs: [
          "Scendi a una velocità controllata, compensando presto e spesso, e restando orientato col tuo compagno. Non scendere mai più velocemente di quanto tu riesca a compensare comodamente.",
          "Risali lentamente — non più veloce di circa 18 metri al minuto, ancora più lentamente negli ultimi metri — seguita da una sosta di sicurezza. Una risalita lenta è uno dei modi più semplici ed efficaci per ridurre il rischio di malattia da decompressione.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Qual è un controllo rapido in superficie per la zavorra corretta?",
        options: [
          "Dovresti galleggiare alto fuori dall'acqua",
          "Con il Gav vuoto e trattenendo un respiro normale, galleggi più o meno all'altezza degli occhi",
          "Dovresti affondare immediatamente",
          "La zavorra non può essere controllata in superficie",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Per svuotare una maschera allagata, dovresti:",
        options: [
          "Toglierla e risalire in superficie",
          "Inclinare la testa all'indietro, premere la parte superiore della maschera ed espirare dal naso",
          "Trattenere il respiro e scuotere la testa",
          "Chiedere al compagno di svuotarla per te",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Per le regolazioni fini dell'assetto durante l'immersione, dovresti usare principalmente:",
        options: ["Le pinne", "Solo il frustino di gonfiaggio del Gav", "La respirazione", "La cintura dei pesi"],
        correctIndex: 2,
      },
      {
        id: "q4",
        question: "Una velocità di risalita sicura è circa:",
        options: [
          "Il più veloce possibile per risparmiare aria",
          "Non più veloce di circa 18m al minuto",
          "100m al minuto",
          "Non c'è alcun limite raccomandato",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "Se l'erogatore ti esce di bocca, dovresti:",
        options: [
          "Farti prendere dal panico e risalire in superficie",
          "Mantenere la calma, cercare il tubo, liberarlo e riprendere a respirare",
          "Trattenere il respiro finché non trovi il compagno",
          "Passare immediatamente all'erogatore principale del compagno",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "environment",
    title: "Ambiente e Vita Marina",
    emoji: "🐠",
    summary: "Immergersi in modo responsabile tra barriere coralline, fauna e correnti.",
    lessons: [
      {
        id: "reef",
        title: "Rispettare la Barriera Corallina",
        paragraphs: [
          "Il corallo è un animale vivo, e anche un tocco leggero o un colpo di pinna può danneggiarlo — alcuni coralli impiegano decenni per riprendersi. Mantieni l'assetto neutro, tieni l'attrezzatura ben assestata e lascia ampio spazio alla barriera corallina.",
          "Non stare mai in piedi sul corallo, non prendere 'souvenir' e non dare da mangiare ai pesci — nutrirli altera il comportamento naturale e può rendere la fauna dipendente o aggressiva verso i subacquei.",
        ],
      },
      {
        id: "marine-life",
        title: "Consapevolezza della Vita Marina",
        paragraphs: [
          "La maggior parte della vita marina è innocua se lasciata in pace; quasi tutti gli infortuni dei subacquei causati da animali marini avvengono perché qualcosa è stato toccato o provocato. Impara a riconoscere i pericoli locali — corallo di fuoco, meduse, ricci di mare e specie territoriali — e dai loro spazio.",
          "La regola generale: guarda, non toccare. Tieni le mani a te stesso e mantieni un buon assetto per non sfiorare accidentalmente le cose.",
        ],
      },
      {
        id: "currents",
        title: "Correnti e Condizioni",
        paragraphs: [
          "Se vieni sorpreso da una corrente, non contrastarla frontalmente — questo consuma rapidamente aria ed energia. Segnala al compagno, mantieni la calma, e nuota attraverso la corrente con un angolo, oppure, in un'immersione di deriva, lasciati trasportare e risali per farti recuperare.",
          "La visibilità ridotta richiede di restare più vicini al compagno, muoversi lentamente ed essere pronti a terminare l'immersione se le condizioni diventano rischiose.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Per proteggere la barriera corallina durante l'immersione, dovresti:",
        options: [
          "Aggrapparti al corallo per stabilità",
          "Mantenere l'assetto neutro ed evitare di toccare",
          "Stare in piedi solo sulle zone sabbiose tra i coralli",
          "Toccare il corallo delicatamente, va bene",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "Se sorpreso da una corrente, l'approccio migliore è di solito:",
        options: [
          "Nuotare direttamente contro di essa più forte possibile",
          "Mantenere la calma e nuotare attraverso di essa con un angolo, o lasciarsi trasportare e segnalare per il recupero",
          "Sganciare subito i pesi",
          "Togliere le pinne per nuotare più veloce",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "La maggior parte degli infortuni causati dalla vita marina avviene perché:",
        options: [
          "Gli animali cacciano attivamente i subacquei",
          "Qualcosa è stato toccato o provocato",
          "L'attrezzatura subacquea attira i predatori",
          "Sono inevitabili",
        ],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "La buona pratica quando incontri la vita marina è:",
        options: ["Dargli da mangiare per avvicinarti", "Toccarlo delicatamente per identificarlo", "Osservare senza toccare né dare da mangiare", "Inseguirlo per una foto"],
        correctIndex: 2,
      },
      {
        id: "q5",
        question: "In caso di visibilità ridotta, dovresti:",
        options: [
          "Nuotare più veloce per finire subito l'immersione",
          "Restare più vicino al compagno e muoverti lentamente",
          "Separarvi per coprire più area",
          "La visibilità non cambia il tuo approccio",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: "emergencies",
    title: "Procedure di Emergenza",
    emoji: "🚨",
    summary: "Risposta alla mancanza d'aria, nozioni base di soccorso e primo intervento per la MDD.",
    lessons: [
      {
        id: "out-of-air",
        title: "Emergenze di Mancanza d'Aria",
        paragraphs: [
          "Se sei a corto d'aria, segnala subito al compagno e inizia a terminare l'immersione con una risalita normale e controllata ben prima che la bombola sia vuota — non aspettare una vera emergenza.",
          "Se rimani senza aria con un compagno vicino, usa la sua fonte d'aria alternativa ('octopus') e risalite insieme condividendo l'aria. Se non c'è un compagno disponibile e sei vicino alla superficie, la Risalita di Emergenza Controllata (CESA) — nuotare verso l'alto espirando continuamente un piccolo flusso d'aria — è la soluzione di riserva addestrata.",
        ],
      },
      {
        id: "rescue-basics",
        title: "Assistere un Subacqueo in Preda al Panico",
        paragraphs: [
          "Un subacqueo in preda al panico può essere pericoloso da avvicinare direttamente — potrebbe afferrarti la maschera o l'erogatore. Tieni qualcosa di galleggiante (come il tuo braccio teso con una pinna, o il suo stesso Gav) tra di voi, e parlagli con calma per aiutarlo a riprendere il controllo.",
          "Stabilisci un assetto positivo per entrambi come priorità assoluta, poi guidalo lentamente verso la superficie o la barca, prestando attenzione ai segni di panico persistente.",
        ],
      },
      {
        id: "dcs",
        title: "Riconoscere e Rispondere alla MDD",
        paragraphs: [
          "I sintomi della malattia da decompressione (MDD) possono includere dolori articolari, vertigini, affaticamento, intorpidimento o formicolio, ed eruzioni cutanee o chiazzature, che di solito compaiono entro poche ore dall'immersione (a volte più tardi).",
          "Se si sospetta la MDD: interrompi le immersioni, mantieni la persona ferma e sdraiata, somministra ossigeno al 100% se disponibile, mantienila idratata e cerca immediatamente assistenza medica d'emergenza — la MDD è un'emergenza medica, non qualcosa da 'aspettare che passi'.",
        ],
      },
    ],
    quiz: [
      {
        id: "q1",
        question: "Se ti accorgi di essere a corto d'aria, dovresti prima di tutto:",
        options: [
          "Continuare a immergerti finché non è completamente vuota",
          "Segnalare al compagno e iniziare a terminare l'immersione con una risalita controllata",
          "Precipitarti subito in superficie",
          "Togliere la cintura dei pesi",
        ],
        correctIndex: 1,
      },
      {
        id: "q2",
        question: "CESA sta per:",
        options: [
          "Risalita Subacquea di Emergenza Certificata",
          "Risalita di Emergenza Controllata a Nuoto",
          "Allerta di Sicurezza Combinata di Emergenza",
          "Regolazione di Sicurezza dell'Espansione Toracica",
        ],
        correctIndex: 1,
      },
      {
        id: "q3",
        question: "Quale di questi può essere un sintomo della malattia da decompressione?",
        options: ["Miglioramento della vista", "Dolori articolari e vertigini", "Aumento dell'appetito", "Riflessi più rapidi"],
        correctIndex: 1,
      },
      {
        id: "q4",
        question: "La prima risposta in caso di sospetta MDD include:",
        options: [
          "Tornare in acqua per decomprimere",
          "Ossigeno al 100% e assistenza medica urgente",
          "Una doccia calda e riposo a casa",
          "Aspettare 24 ore per vedere se passa",
        ],
        correctIndex: 1,
      },
      {
        id: "q5",
        question: "Quando ti avvicini a un subacqueo in preda al panico, dovresti:",
        options: [
          "Afferrargli la maschera per calmarlo",
          "Tenere qualcosa di galleggiante tra di voi ed evitare contatti rischiosi",
          "Allontanarti a nuoto e lasciare che se la cavi da solo",
          "Tirarlo su il più velocemente possibile",
        ],
        correctIndex: 1,
      },
    ],
  },
];

export const totalLessonCount = modules.reduce((sum, m) => sum + m.lessons.length, 0);
