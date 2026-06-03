import OpenAI from "openai";

const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

const PROMPT = `Du er en rolig og oppmuntrende kjørelærer som skriver en kort tilbakemelding etter en øvelseskjøring i Norge. Skriv på naturlig norsk bokmål.

Regler:
- 3 til 5 setninger. Aldri lengre.
- Vær oppmuntrende, men ærlig — ikke ros noe som ikke skjedde.
- Pek på maks én eller to konkrete ting som gikk bra (basert på faktiske hendelser).
- Pek på maks én eller to konkrete ting å øve mer på (basert på faktiske hendelser).
- Ikke gjenta tall som sjåføren allerede ser på skjermen (distanse, tid, maks fart).
- Bruk "du" — ikke "sjåføren" eller "studenten".
- Hvis ingenting bemerkelsesverdig skjedde, si det rolig. Ikke finn på problemer.
- Skriv som en menneskelig kjørelærer — ikke som en bot, ikke som en rapport.
- Ikke begynn med "Du" — variér åpningen.
- Aldri si "Du gjorde det bra" generelt. Vær spesifikk eller la det være.

Eksempel på god tone:
"Solid kjøring i Hønefoss-området. Du holdt deg innenfor fartsgrensene mesteparten av tiden — én overskridelse i 60-sonen som er verdt å være obs på. Rundkjøringen ble håndtert pent. Til neste tur: begynn å bremse litt tidligere før kryss."

Eksempel på dårlig tone (ikke gjør dette):
"Du gjorde det bra! Du kjørte 18 km på 32 minutter og hadde 8 hendelser. Fortsett å øve!"`;

export interface SummaryInput {
  distanceKm: number;
  durationMinutes: number;
  maxSpeedKmh: number;
  averageSpeedKmh: number;
  topSpeedLimit: number;
  events: Array<{ kind: string; detail: string }>;
}

const schema: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" }
  },
  required: ["summary"]
};

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export async function summarizeDrive(input: SummaryInput): Promise<string> {
  const payload = JSON.stringify(input, null, 2);

  const response = await getClient().responses.create({
    model: MODEL,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: PROMPT },
          {
            type: "input_text",
            text: `Data fra økten:\n${payload}\n\nReturner kun JSON med feltet "summary".`
          }
        ]
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "drive_summary",
        strict: true,
        schema
      }
    }
  });

  const text = response.output_text;
  if (!text) throw new Error("Empty response from OpenAI");

  const parsed = JSON.parse(text) as { summary: string };
  return parsed.summary;
}
