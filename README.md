# 金魚街 개인 홈

비 오는 거리와 금붕어를 테마로 만든 개인 홈이에요. 설치하거나 변환할 것 없이 이 폴더를 그대로 깃허브에 올리면 돼요.

## 내 컴퓨터에서 미리 보기

이 폴더에서 아래 명령을 실행하고 http://localhost:4173 을 열어요. `index.html`을 두 번 눌러 열면 내용을 읽지 못해요.

```powershell
node preview.mjs
```

## 깃허브에 올리기

1. github.com에서 **New repository**를 눌러 저장소를 만들어요. 무료 계정은 **Public**이어야 홈이 열려요.
2. 저장소 화면의 **uploading an existing file**을 누르고, 이 폴더 **안에 있는 것 전부**를 끌어다 놓은 뒤 **Commit changes**를 눌러요. `index.html`이 저장소 맨 위에 보여야 해요.
3. **Settings > Pages**에서 Source를 **Deploy from a branch**, Branch를 **main**과 **/(root)**로 고르고 저장해요. 1~2분 뒤에 주소가 나와요.

## 도메인 연결하기

홈 주소는 **sevenloves.me**예요. 이 폴더에 `CNAME` 파일(`sevenloves.me` 한 줄)이 이미 들어 있어서, 저장소에 올리면 깃허브가 이 주소로 연결해요. 지우면 연결이 끊겨요.

1. 저장소를 올린 뒤 **Settings > Pages > Custom domain**에 `sevenloves.me`가 적혀 있는지 봐요. 비어 있으면 적고 저장해요.
2. 도메인을 산 곳의 DNS 설정에서 아래처럼 적어요.

| 쓰려는 주소 | 종류 | 이름(호스트) | 값 |
|---|---|---|---|
| `sevenloves.me` | A | `@` | `185.199.108.153` |
| | A | `@` | `185.199.109.153` |
| | A | `@` | `185.199.110.153` |
| | A | `@` | `185.199.111.153` |
| `www.sevenloves.me` | CNAME | `www` | `깃허브아이디.github.io` |

3. 길게는 하루쯤 걸려요. 확인이 끝나면 같은 화면의 **Enforce HTTPS**를 켜요.
4. 카카오톡이나 X에 주소를 붙였을 때 나오는 그림과 주소는 `index.html`에 `https://sevenloves.me/`로 적혀 있어요. 주소를 바꾸면 `CNAME`과 그 줄들을 같이 바꿔요.
5. 관리 화면(`sevenloves.me/write.html`)은 깃허브 아이디와 저장소 이름을 짐작하지 못하니, ‘깃허브 연결’에서 직접 적어요.

## 글쓰기와 관리

홈 주소 뒤에 `write.html`을 붙이면 관리 화면이 열려요. 처음 한 번 깃허브와 연결해야 해요.

1. [토큰 만들기](https://github.com/settings/personal-access-tokens/new)를 열어요.
2. Repository access에서 **Only select repositories**를 누르고 이 저장소 하나만 골라요.
3. Repository permissions의 **Contents**를 **Read and write**로 바꾸고 만들어요.
4. 관리 화면의 ‘깃허브 연결’에 아이디, 저장소 이름, 토큰을 넣어요.

토큰은 비밀번호와 같아요. 다른 사람에게 보여 주지 말고, 공용 컴퓨터에서는 ‘계속 기억하기’를 켜지 마세요.

| 메뉴 | 하는 일 |
|---|---|
| 쓰기 | 글 모드와 HTML 모드로 로그 올리기. 글 모드 도구: 굵게, 기울임, 굵은 기울임, 밑줄, 취소선, 글씨 크기, 자간, 글씨색, 형광펜, 서식 지우기, 제목, 정렬, 목록, 인용, 접기, 구분선, 링크, 사진, 영상, 되돌리기(Ctrl+Z)와 다시 하기(Ctrl+Y). 글씨색과 형광펜은 ‘저장’을 누르면 자주 쓰는 색으로 남는데, 이 브라우저에만 저장돼요 |
| 글 목록 | 고치기, 지우기 |
| 소개 | 홈 이름, 이름(지금은 Lucky Strike), 페어 시작일, 두 사람 소개(七·梅花의 영어 한 줄과 소개 글), 포스터 아래 두 글(제목, 영어 제목, 글, 아래 회색 광둥어 글), 簡介 아래 회색 글. 저장하면 이 칸들만 바꿔 넣어서 다른 꾸밈 글과 시는 그대로예요 |
| 배너 | 이웃 홈 배너(`banners`: 홈 이름 title, url, image)와 내 배너(`myBanner`). 배너 화면에는 내 배너 그림과 걸어 둔 배너만 있고, 걸어 둔 배너는 (一)(二) 번호 옆에 홈 이름이 나와요. 내 배너 코드는 링크 허브에서 따로 줘요. 내 배너는 금붕어가 헤엄치는 GIF(`media/banner/banner.gif`, 600×120을 200×40으로 걸어요)예요. 그림은 `assets/js/banner.js`가 `myBanner.photo`의 사진으로 그리고, `image`를 비우면 화면에서 바로 그린 멈춘 배너를 보여 줘요 |
| 방명록 | 방명록을 담을 Supabase 프로젝트 주소와 공개 키(`guestbook`). 주인 계정으로 들어오면 봉인한 병까지 읽고 지울 수 있어요. 들어온 상태는 그 탭을 닫으면 잊어요 |
| 노래 | 유튜브 주소나 음악 파일(섞어도 돼요). 유튜브 곡도 영상 칸은 띄우지 않고 소리만 나와요 |
| 메시지 | 첫 화면 알림과 메시지 창의 대화(`content/messages.txt`). 줄 끝에 \|pop을 붙인 말이 알림으로 떠요 |
| 단말기 | 첫 화면 오른쪽 위 건물 위의 하얀 십자(메시지 창의 십자도)로 여는 Clover의 단말기(`assets/js/terminal.js`, 모양은 `assets/css/term.css`). 처음엔 잠겨 있고 가운데 십자를 길게 눌러 풀어요. 글은 영어·광둥어 밑에 작은 한국어 번역. 페리 시간표는 `content/ferry.txt`를 고치면 돼요 |

공개 저장소에 올린 글과 파일은 지운 뒤에도 깃허브의 이전 기록에서 볼 수 있어요. 비밀로 둘 내용은 올리지 마세요.

## 방명록(漂流瓶)

메뉴의 漂流瓶에서 방문자가 편지를 써서 병에 넣고 격벽 너머 데드존의 바다로 던져요. 바다에는 최근 병 60개가 떠 있고, 누르면 건져서 읽어요. ‘봉인하기’를 고른 병은 이름만 보이고 편지는 주인만 읽어요. 병은 무료 Supabase에 쌓여요. 처음 한 번만 이렇게 해 두면 돼요.

1. [supabase.com](https://supabase.com)에 가입하고 **New project**를 만들어요. 지역은 가까운 곳(Seoul)을 골라요. 데이터베이스 비밀번호는 따로 잘 적어 두세요.
2. 왼쪽 **SQL Editor**를 열고 이 저장소의 `supabase/guestbook.sql`을 통째로 붙여 넣어요. 그 안의 `내-이메일@example.com` 두 곳을 3번에서 만들 주인 계정 이메일로 바꾼 뒤 **Run**을 눌러요. 저장소 파일에는 이메일을 적지 마세요.
3. **Authentication → Users → Add user → Create new user**에서 주인 계정을 만들어요. **Auto Confirm User**를 켜 두면 메일 확인 없이 바로 써요.
4. **Authentication**의 가입 설정에서 **Allow new users to sign up**을 꺼요. 그래야 다른 사람이 계정을 만들 수 없어요.
5. **Project Settings → API Keys**(또는 Data API)에서 **Project URL**과 공개 키(**anon** 또는 **publishable**)를 복사해 관리 화면 **방명록** 탭에 넣고 저장해요.

공개 키는 홈에 그대로 실려도 괜찮은 키예요. 방문자는 이 키로 병을 던지고 떠 있는 병을 보는 것만 할 수 있어요. **service_role**이나 **secret** 키는 모든 걸 열 수 있으니 어디에도 붙여 넣지 마세요. 무료 프로젝트는 한동안 아무도 쓰지 않으면 잠들 수 있어요. 그러면 Supabase 화면에서 다시 깨우면 돼요.

연결 전에는 바다에 안내가 뜨고, 던지는 모습만 보여 주고 저장은 하지 않아요. 바다 그림은 `assets/js/bottle.js`, 격벽에 적힌 글은 `content/site.json`의 `words.bottle`이에요.

처음부터 떠 있는 병은 둘이에요. 세븐의 편지(검은 병)는 `words.bottle.first`, 린다이위의 편지(잿빛 병에 끈, 흰 테)는 `words.bottle.second`. `lines`는 [원문, 해석] 짝이고 해석은 화면에서 괄호 안에 붙어요. `lang`은 원문 한자의 언어(`zh-Hans`는 간체 중국어, 비우면 광둥어)예요.

## 파일

- `content/` 글과 설정. 관리 화면이 여기를 고쳐요.
- `media/` 올린 사진과 음악
- `assets/` 디자인과 움직임

## 첫 화면 꾸밈

- 사진: `media/home/left.webp`(왼쪽 위)와 `media/home/right.webp`(오른쪽 아래). 같은 이름으로 바꿔 넣으면 돼요.
- 노래: `content/site.json`의 `tracks`에 적힌 순서대로 재생돼요. mp3는 `media/music/`에 넣고 `media/music/파일.mp3`로, 유튜브는 `https://youtu.be/영상ID`로 적어요. 지금은 테마곡 셋(天光之前, 林深, 未講出口) 다음에 유튜브 아홉 곡이 이어져요.
- 프로필 창: 왼쪽 위 사진(7)을 누르면 `content/profile-7.html`, 오른쪽 아래 사진(Clover)을 누르면 `content/profile-clover.html`의 내용이 창으로 떠요. 이 파일을 고치면 창 내용이 바뀌어요. 그림은 `media/profile/`에 있어요(같은 이름으로 바꿔 넣으면 돼요).
- 소개 포스터: 머리 제목 梅花七(클로버 7, 7과 Clover가 한 장의 카드 두 면이라는 뜻), 룩 백 포스터처럼 사진에 걸친 필기체 이름(Great Vibes), 두 사람 소개(한국어, 끝은 그 사람 말투), 광둥어 簡介, 카드 세 장. 맨 아래는 칸을 띄우지 않고 붙인 두 줄: 퍼즐(3×3 조각 중 넷이 빠져나와 있고 마우스를 대거나 누르면 맞춰짐, 그림은 `media/about/jig.webp`) 옆에 흑룡 글, 함께한 날(큰 숫자와 第一百二十三日 같은 한자 셈)과 梅花七 표시 / 시경 「擊鼓」(세로쓰기, 死生契闊 연을 굵게)와 주제곡(재생 목록에서 `media/`로 시작하는 곡을 그대로 읽음) 옆에 꽁초 글. 두 글은 `words.poster.notes`(한국어 `ko` 밑에 광둥어 `hk`가 칸 끝까지 채워지고, 남는 줄은 잘림). 簡介 단 아래 회색 글은 `words.poster.fill`. 함께한 날은 `content/site.json`의 `about.since`(지금은 2026-08-16)를 1일로 세고, 자정이 지나면 저절로 하루 늘어나요. 글은 `content/site.json`의 `words.poster`, 사진은 `media/about/`(이름-raw.webp는 조준경 안에 보이는 회색 원본)이에요. 카드를 누르면(키보드는 Enter) 뒤집혀 7에서 Clover로 바뀌고, PC에서 사진에 마우스를 대면 조준경 안에서만 원본이 크게 보여요.
- 갤러리(畫廊): 관리 화면 **갤러리** 탭에서 그림을 더하고, 순서를 바꾸고, 지워요. 목록은 `content/site.json`의 `gallery`예요. 그림은 줄마다 같은 높이로 자르지 않고 늘어놓고(목록에서는 흑백), 누르면 어두운 바탕에 제 색으로 크게 보여요.
- 비 소리: `media/sound/rain.mp3`가 어느 화면에서나 노래 밑에 깔려요. 음악 막대 위의 雨를 누르면 끄고 켜고, 그 선택은 이 브라우저에 기억돼요. 크기는 음악 막대 소리 크기를 따라가며 노래보다 조금 작아요(`assets/js/rain.js`의 `LEVEL`). 노래와 비는 들어오자마자 틀지만, 브라우저가 소리를 막으면 처음 누르거나 톡 칠 때 나와요.
- 글 읽기: 글 위쪽의 ‘자간 − 0 +’로 읽는 사람이 자간을 넓히고 좁힐 수 있어요. 이 브라우저에 기억돼요.
- 광둥어 글자: `content/site.json`의 `words`. 글자를 바꾸면 글꼴도 알아서 맞춰져요. `tiles`는 사진 위 글자 칸(사진마다 세 낱말까지), `labels`는 금붕어 선택 영역의 이름표예요.

## 금붕어 색

금붕어는 모두 검은 점으로 그려요. `assets/js/app.js` 위쪽의 `COATS`에 무늬가 네 가지(무늬 없음, 머리와 지느러미 끝만 진하게, 얼룩, 등만 연하게) 있고, 어느 금붕어가 무슨 무늬인지는 `stockWater`의 `coat`에서 정해요. 점 굵기는 `assets/js/fish3d.js`의 `CELL`에서 바꿔요.

글꼴은 Archivo, Noto Serif KR, Noto Serif HK, Noto Sans HK, Pretendard를 써요. 굵은 한국어 제목은 Pretendard예요.
