# 퇴직금 예상 계산기

> 퇴사를 고민 중인 당신이, HR에 물어보기 전에, '대략 이 정도'라는 마음의 기준을 갖게 해주는 계산기.

## 특징

- **범위 제공**: 단일 숫자가 아닌 "약 X만원 ~ Y만원" 형식으로 예상 범위 표시
- **입력 최소화**: 필수 3개 (입사일, 퇴사예정일, 월급여)
- **비교 유도 제거**: 회사 지급액 입력 필드 없음
- **안심 카피**: 결과와 면책 문구가 같은 시선 흐름에
- **모바일 퍼스트**: 40-50대 친화적 UI

## 기술 스택

- HTML5
- CSS3 (CSS Variables)
- Vanilla JavaScript (ES6+)
- No build tools required

## 실행 방법

```bash
# 로컬에서 실행
cd retirement-calculator

# Python 3
python -m http.server 8000

# Node.js (npx)
npx serve

# 브라우저에서 열기
open http://localhost:8000
```

## 배포

Vercel, Netlify, GitHub Pages 등에 정적 파일로 배포 가능.

```bash
# Vercel CLI
npx vercel

# Netlify CLI
npx netlify deploy --prod
```

## 계산 방식

```
기본 공식: (1일 평균임금) × 30일 × (재직일수 ÷ 365)

범위 계산:
- 하한: 기본급만으로 계산
- 상한: 기본급 + (연간상여금/12) + 고정수당으로 계산
- 최소 범위 폭: 200만원 보장
- 표시: 100만원 단위 반올림
```

## 주의사항

⚠️ **이 계산기는 참고용 예상치이며, 법적 효력이 없습니다.**

실제 퇴직금은 회사의 평균임금 산정 기준에 따라 다를 수 있습니다.
정확한 퇴직금은 소속 회사 또는 공인노무사에게 문의하세요.

## 라이선스

MIT
