# MO:ON · 스케쥴 관리

캘린더와 스케쥴을 카테고리별로 정리하는 모바일 중심 일정 관리 서비스입니다.

- **배포 주소**: https://sunhyue1027-pixel.github.io/mini_sns/
- **기술 스택**: React 19 · Vite · React Router(HashRouter) · Supabase(Auth + Postgres) · lucide-react

## 페이지 구성

| 페이지 | 경로 | 주요 기능 |
| --- | --- | --- |
| 로그인/회원가입 | (비로그인 시) | 탭 전환, 이메일 로그인, SNS 로그인 버튼(카카오/Google/GitHub) 세로 나열 |
| 캘린더(홈) | `#/` | 월간 캘린더, 오늘 날짜 강조, 일정별 컬러, 오늘의 진행률, 날짜별 완료 체크 |
| SNS 피드 | `#/feed` | **약속 장소 근처 맛집·카페·놀 곳 추천** + 인스타그램형 게시물 목록(사진·캡션·장소·좋아요·댓글) |
| 피드 작성/수정 | `#/feed/new` | 캡션 → Unsplash 랜덤 이미지(또는 내 사진 업로드) 선택 → 장소 태그 |
| 피드 상세 | `#/feed/:id` | 사진, 캡션, 좋아요, 댓글 작성/삭제, 태그된 장소 근처 추천 |
| 일정 목록 | `#/posts` | 카드/리스트 보기, 날짜·시간순 정렬, 상태·카테고리 필터, 완료 체크 |
| 일정 상세 | `#/posts/:id` | 상세정보, 완료 변경, 수정/삭제, 투두리스트, 약속 장소 근처 추천 |
| 일정 작성/수정 | `#/posts/new` | 날짜·시간 선택, **약속 장소 검색**, 사용자 지정 컬러, 카테고리, 알림, Unsplash 이미지 |
| 메모장 | `#/memos` | 메모 작성/수정/삭제, 카드형 목록, 작성 날짜 |
| 마이페이지 | `#/my` | 프로필 사진 업로드, 내 게시물 그리드, 회원정보 수정, 알림 설정, 다크모드·주 시작 요일, 카테고리 관리, 로그아웃 |

## 데이터베이스 (Supabase)

| 테이블 | 설명 |
| --- | --- |
| `moon_users` | 사용자 번호(자동 증가), 이메일, 이름, 프로필 사진(`avatar_url`), 가입일 + 설정값. 비밀번호는 Supabase Auth가 암호화 저장 |
| `moon_posts` | 일정(나만 보기): 제목, 내용(`caption`), 날짜/시간, **약속 장소(이름·주소·위도·경도)**, 컬러, 카테고리, 알림, 완료 여부, 이미지 |
| `moon_feeds` | SNS 피드 게시물: `id`, `user_id`, `caption`, `image_url`, `likes_count`, 장소 태그, `created_at` |
| `moon_comments` | 댓글: 내용, 작성자(`user_id`), 게시물(`feed_id`), 작성일 |
| `moon_categories` | 사용자별 카테고리 + 색상 (가입 시 기본 4개 생성) |
| `moon_todos` | 일정별 투두리스트 |
| `moon_memos` | 개인 메모 |

- 한 사용자가 여러 게시물 작성(1:N), 한 게시물에 여러 사용자가 댓글(1:N), 한 사용자가 여러 게시물에 댓글(1:N)
- 좋아요는 별도 테이블 없이 `likes_count`로 관리 (`moon_like_feed` 함수로 ±1)
- RLS: 일정·투두·메모는 본인만, 피드·댓글은 로그인 사용자 모두 조회(작성·수정·삭제는 본인만). 다른 사용자의 이메일은 컬럼 권한으로 숨김
- 사진은 Storage `moon-avatars`(프로필), `moon-feed`(피드) 버킷 — 본인 폴더에만 업로드

### 약속 장소 주변 추천
- 장소 검색: OpenStreetMap **Nominatim** / 주변 장소: **Overpass API** (API 키 불필요, 서버 3곳 순차 시도)
- 맛집(음식점) · 카페·디저트 반경 700m, 놀 곳(공원·전시·방탈출·영화관 등) 반경 1.5km를 가까운 순으로 표시
- 별점·후기는 OSM에 없어서 각 장소의 **카카오맵 링크**로 연결
- 회원가입 시 트리거(`moon_handle_new_user`)가 프로필과 기본 카테고리를 자동 생성

### 게시물 이미지 작성 방식
1. 내용 입력 → 2. Unsplash 랜덤 이미지 6장 표시 → 3. 선택(새로고침으로 다른 이미지) → 4. 선택한 링크를 `image_url`에 저장

`VITE_UNSPLASH_ACCESS_KEY`가 없으면 Picsum(Unsplash 사진 기반) 랜덤 이미지로 대체됩니다.

## 로컬 실행

```bash
cp .env.example .env   # 값 채우기
npm install
npm run dev
```

## 배포

`main` 브랜치에 push하면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드 후 GitHub Pages에 자동 배포합니다.
저장소 Secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, (선택) `VITE_UNSPLASH_ACCESS_KEY`
