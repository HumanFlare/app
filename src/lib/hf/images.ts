import { randomInt, randomUUID } from "crypto";
import { seal } from "./crypto";

const CATS = [
  { n: "ônibus", e: "🚌" }, { n: "bicicletas", e: "🚲" }, { n: "árvores", e: "🌳" },
  { n: "carros", e: "🚗" }, { n: "semáforos", e: "🚦" }, { n: "casas", e: "🏠" },
];

/** A resposta correta fica só dentro do ticket criptografado; o cliente nunca a vê. */
export function makeImageChallenge(site: string) {
  const target = CATS[randomInt(CATS.length)];
  const others = CATS.filter((c) => c !== target);
  const correct = new Set<number>();
  const n = randomInt(3, 5);
  while (correct.size < n) correct.add(randomInt(9));
  const tiles = Array.from({ length: 9 }, (_, i) => (correct.has(i) ? target.e : others[randomInt(others.length)].e));
  const ticket = seal({ site, correct: [...correct].sort(), jti: randomUUID() }, 120);
  return { prompt: `Selecione todas as imagens com ${target.n}`, tiles, ticket };
}
