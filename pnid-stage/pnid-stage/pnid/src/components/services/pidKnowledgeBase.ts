// Base de connaissances P&ID pour le chatbot
export interface PIDKnowledge {
    question: string;
    answer: string;
    keywords: string[];
}

export const pidKnowledgeBase: PIDKnowledge[] = [
    {
        question: "Qu'est-ce qu'un P&ID ?",
        answer: "Un P&ID (Piping and Instrumentation Diagram) est un diagramme technique qui montre les tuyauteries, les instruments et les équipements d'un procédé industriel. Il représente la logique de contrôle et les interconnexions entre les différents éléments du système.",
        keywords: ["p&id", "diagramme", "tuyauterie", "instrumentation", "définition"]
    },
    {
        question: "Que signifient les symboles de vannes ?",
        answer: "Les vannes sont représentées par différents symboles selon leur type : vanne manuelle (triangle), vanne motorisée (triangle avec M), vanne de régulation (triangle avec ligne ondulée), vanne de sécurité (triangle avec ressort), etc.",
        keywords: ["vanne", "symbole", "manuelle", "motorisée", "régulation", "sécurité"]
    },
    {
        question: "Comment lire les numéros d'identification des instruments ?",
        answer: "Les instruments suivent la norme ISA avec un code à lettres : première lettre = variable mesurée (P=pression, T=température, F=débit, L=niveau), lettres suivantes = fonction (I=indicateur, C=contrôleur, T=transmetteur, V=vanne). Exemple : TIC-101 = Contrôleur Indicateur de Température n°101.",
        keywords: ["instrument", "tag", "isa", "identification", "numéro", "code"]
    },
    {
        question: "Que représentent les différents types de lignes ?",
        answer: "Les lignes continues représentent les tuyauteries de procédé, les lignes pointillées les signaux pneumatiques, les lignes avec des tirets les signaux électriques, et les lignes doubles les connexions logicielles ou de communication.",
        keywords: ["ligne", "tuyauterie", "signal", "pneumatique", "électrique", "communication"]
    },
    {
        question: "Comment identifier les équipements principaux ?",
        answer: "Les équipements sont représentés par des formes géométriques standardisées : rectangles pour les échangeurs, cercles pour les réservoirs, formes complexes pour les pompes et compresseurs. Chaque équipement a un numéro d'identification unique.",
        keywords: ["équipement", "échangeur", "réservoir", "pompe", "compresseur", "identification"]
    }
];

export class PIDChatbotService {
    private knowledgeBase: PIDKnowledge[];

    constructor() {
        this.knowledgeBase = pidKnowledgeBase;
    }

    findAnswer(userInput: string): string {
        const input = userInput.toLowerCase();

        // Recherche par mots-clés
        for (const knowledge of this.knowledgeBase) {
            if (knowledge.keywords.some(keyword => input.includes(keyword))) {
                return knowledge.answer;
            }
        }

        // Réponse par défaut
        return "Je ne trouve pas d'information spécifique sur ce sujet. Pouvez-vous reformuler votre question ou demander des informations sur les P&ID, les symboles, les instruments, les vannes ou les équipements ?";
    }

    getSuggestions(): string[] {
        return [
            "Qu'est-ce qu'un P&ID ?",
            "Comment lire les symboles de vannes ?",
            "Que signifient les codes d'instruments ?",
            "Types de lignes dans un P&ID",
            "Identification des équipements"
        ];
    }
}
