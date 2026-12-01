// 약봉투·처방전·영양제 라벨 사진 → 약 목록(JSON)
// - 로그인한 회원만 호출 (Supabase가 JWT를 확인)
// - 사진은 Claude에게 읽히기만 하고 어디에도 저장하지 않습니다
// - ANTHROPIC_API_KEY 비밀값이 없으면 { configured: false } 를 돌려주고, 앱은 샘플 결과를 보여 줍니다
import Anthropic from "npm:@anthropic-ai/sdk";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MEDIA = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof MEDIA)[number];

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["readable", "kind", "source", "issued_date", "message", "meds"],
  properties: {
    readable: { type: "boolean", description: "약 정보를 하나 이상 읽었으면 true" },
    kind: { type: "string", enum: ["pharmacy_bag", "prescription", "supplement", "other"] },
    source: { type: "string", description: "약국·병원 이름 또는 영양제 브랜드. 없으면 빈 문자열" },
    issued_date: { type: "string", description: "조제일/처방일 YYYY-MM-DD. 없으면 빈 문자열" },
    message: { type: "string", description: "읽지 못했거나 확인이 필요한 점을 어르신도 알기 쉬운 한국어 한 문장으로. 없으면 빈 문자열" },
    meds: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "purpose", "dose", "slots", "meal", "days", "note", "confident"],
        properties: {
          name: { type: "string", description: "인쇄된 약/제품 이름 그대로 (예: 아모잘탄정5/50mg)" },
          purpose: { type: "string", description: "효능을 쉬운 말로 (예: 혈압약, 소화제, 비타민D). 모르면 빈 문자열" },
          dose: { type: "string", description: "1회 양을 쉬운 말로: '1알', '반 알', '2알', '1포', '1캡슐', '10ml'" },
          slots: {
            type: "array",
            items: { type: "string", enum: ["morning", "lunch", "dinner", "bed"] },
          },
          meal: { type: "string", enum: ["before", "after", "any"] },
          days: { type: "integer", description: "총 복용일수. 계속 먹는 영양제이거나 모르면 0" },
          note: { type: "string", description: "주의사항 짧게 (예: 졸릴 수 있어요). 없으면 빈 문자열" },
          confident: { type: "boolean", description: "글자가 흐리거나 추측했으면 false" },
        },
      },
    },
  },
} as const;

const PROMPT = `이 사진은 한국 약국의 약봉투/복약안내문, 병원 처방전, 또는 영양제 라벨일 수 있어요.
복약 알림 앱에 등록할 수 있게 사진에 있는 약(제품)을 하나씩 정리해 주세요.

규칙:
- 사진에 실제로 보이는 정보만 쓰세요. 보이지 않는 약을 지어내지 마세요.
- 하루 횟수를 먹는 때(slots)로 바꿉니다: 1일 1회 → morning (취침 전/자기 전이라고 쓰여 있으면 bed, 저녁이라고 쓰여 있으면 dinner),
  1일 2회 → morning, dinner / 1일 3회 → morning, lunch, dinner / 1일 4회 → morning, lunch, dinner, bed.
  아침·점심·저녁·취침전 칸에 표시가 있으면 그 표시를 따르세요.
- 식후30분·식후 → after, 식전 → before, 공복·아무때나·표시 없음 → any (처방약에 표시가 없으면 after).
- 1회 투약량 1정 → '1알', 0.5정 → '반 알', 캡슐 → '1캡슐', 산제/가루 → '1포'.
- 총 투약일수(예: 7일분)를 days에, 영양제처럼 기간이 없으면 0.
- 이미지가 약과 관계없거나 너무 흐려 읽을 수 없으면 readable=false, meds=[], message에 다시 찍는 요령을 적어 주세요.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST만 받아요" }, 405);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ configured: false });

  let image = "";
  let mediaType: Media = "image/jpeg";
  try {
    const body = await req.json();
    image = String(body.image || "");
    if (MEDIA.includes(body.mediaType)) mediaType = body.mediaType;
  } catch {
    return json({ error: "사진을 받지 못했어요" }, 400);
  }
  if (!image || image.length > 7_000_000) return json({ error: "사진이 없거나 너무 커요" }, 400);

  const client = new Anthropic({ apiKey });
  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
            { type: "text", text: PROMPT },
          ],
        },
      ],
      // deno-lint-ignore no-explicit-any
    } as any);

    if (res.stop_reason === "refusal") {
      return json({ configured: true, result: { readable: false, kind: "other", source: "", issued_date: "", message: "이 사진은 읽을 수 없어요. 약봉투나 처방전만 찍어 주세요.", meds: [] } });
    }
    if (res.stop_reason === "max_tokens") return json({ error: "약이 너무 많아 다 읽지 못했어요. 나눠서 찍어 주세요" }, 422);
    // deno-lint-ignore no-explicit-any
    const text = (res.content as any[]).filter((b) => b.type === "text").map((b) => b.text).join("");
    return json({ configured: true, result: JSON.parse(text) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "지금 요청이 많아요. 잠시 뒤 다시 해 주세요" }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "사진 읽기 설정에 문제가 있어요 (관리자 확인 필요)" }, 500);
    if (e instanceof Anthropic.BadRequestError) return json({ error: "사진을 읽지 못했어요. 다른 사진으로 해 주세요" }, 400);
    if (e instanceof Anthropic.APIError) return json({ error: "사진 읽기 서버가 잠시 바빠요. 다시 해 주세요" }, 502);
    if (e instanceof SyntaxError) return json({ error: "읽은 내용을 정리하지 못했어요. 다시 해 주세요" }, 502);
    return json({ error: "사진을 읽지 못했어요" }, 500);
  }
});
