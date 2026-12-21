/* 파이썬 코딩 코넬 노트 데이터 (eg3) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "eg-release",
 "s": "eg",
 "area": "패키징·배포",
 "title": "버전 정책과 파이썬 릴리스 주기",
 "kw": [
  "PEP 440",
  "SemVer",
  "PEP 602",
  "지원 기간(bugfix/security)",
  "PEP 387 폐기 정책",
  "DeprecationWarning",
  "requires-python",
  "CI 매트릭스"
 ],
 "cues": [
  [
   "PEP 440 버전 체계는 SemVer와 무엇이 다른가?",
   "PEP 440은 [N!]릴리스[{a|b|rc}N][.postN][.devN][+local] 구조의 \"정렬 규칙\"이다(dev < a < b < rc < 최종 < post, epoch N!이 최우선). SemVer는 MAJOR.MINOR.PATCH에 \"호환성 약속\"이라는 의미를 싣는 사회적 규약이다. PEP 440은 의미를 강제하지 않으므로 SemVer 문자열도 정규화되어 읽히지만(2.0.0-beta.1 → 2.0.0b1, +빌드메타 → local), 파이썬 자체의 3.x 마이너 릴리스는 폐기 API를 제거할 수 있어 SemVer가 아니다."
  ],
  [
   "PEP 602 연간 릴리스 주기의 일정과 지원 기간은?",
   "매년 10월 새 기능 버전. 약 17개월 개발: 알파 7개월 → 베타1(5월, 기능 동결) → 베타 4회 3개월 → RC 2개월 → 10월 최종. 지원은 출시 후 5년: 3.13부터 2년 버그픽스 + 3년 보안 전용(3.9~3.12는 1.5년 + 3.5년). 다음 버전 개발은 직전 버전 베타1 시점에 시작되어 12개월 간격이 유지된다."
  ],
  [
   "2026년 12월 기준 파이썬 버전별 지원 상태는?",
   "devguide 기준: 3.15(2026.10.9 출시, bugfix, EOL 2031-10), 3.14(2025.10.7, bugfix, 2030-10), 3.13(security 전환, 2029-10), 3.12(security, 2028-10), 3.11(security, 2027-10). 3.10은 2026-10에 EOL. 3.16은 PEP 826 일정으로 2027년 10월 초 출시 예정."
  ],
  [
   "PEP 387 폐기(deprecation) 정책의 핵심 규칙은?",
   "① 호환되지 않는 변경은 연속 두 릴리스 사이에 예고 없이 할 수 없다 ② 제거 전 최소 2개 마이너 버전(=최소 2년) 동안 경고(보통 DeprecationWarning), 5년 대기를 선호 ③ soft deprecation은 경고·제거 일정 없이 문서로만 \"새 코드에 쓰지 말라\" ④ 위험하거나 보안상 깨진 기능만 운영위원회(SC) 승인으로 기간 단축."
  ],
  [
   "파이썬 2→3 전환에서 얻은 교훈과 이후 정책 변화는?",
   "3.0(2008.12)부터 2.7 EOL(2020.1.1)까지 약 12년 공존. 교훈: ① bytes/str 분리 같은 의미 변경은 2to3 같은 기계 변환으로 해결되지 않는다 ② 의존성 그래프 전체가 함께 움직여야 하므로 공존 코드(six, __future__)가 필요했다 ③ 빅뱅 단절은 생태계 비용이 막대하다. 이후 파이썬은 \"두 번째 2→3은 없다\"는 원칙 아래 PEP 387의 점진 폐기와 연간 소폭 변경으로 전환했다."
  ],
  [
   "라이브러리 CI 매트릭스는 어떻게 설계하는가?",
   "① requires-python 하한 = 지원하는 가장 오래된 비-EOL 버전 ② 그 하한부터 최신 안정판까지 전 버전 + 다음 버전 베타(실패 허용) ③ free-threaded 빌드(3.14t) 축 추가 ④ -W error::DeprecationWarning으로 다음 제거를 미리 감지 ⑤ 최저 의존성 버전 잡(lowest resolution)으로 하한 선언 검증. 과학 생태계는 SPEC 0처럼 출시 후 약 3년 지원이라는 별도 관례를 쓴다."
  ]
 ],
 "notes": "## 1. 개념 — 두 층위의 버전\n- **런타임 릴리스**: CPython 자체의 3.X.Y. 일정은 PEP 602(연간 주기), 버전별 일정 PEP(3.14는 PEP 745, 3.15는 PEP 790, 3.16은 PEP 826), 폐기 규칙은 PEP 387.\n- **패키지 버전**: PyPI 배포물의 버전 문자열. 문법과 정렬·비교 규칙은 PEP 440(현재는 PyPA 사양 문서가 정본).\n- 둘을 잇는 고리: pyproject.toml의 requires-python, 의존성 지정자(>=, ~=, ==1.4.*), CI 매트릭스.\n\n## 2. PEP 440 — 정렬 규칙이지 의미 규약이 아니다\n| 구성 | 형식 | 예 | 정렬 위치 |\n|---|---|---|---|\n| epoch | N! | 1!0.5 | 최우선(버전 체계 변경 시 탈출구) |\n| release | N(.N)* | 3.15.0 | 뒤쪽 0은 무시(1.0 == 1.0.0) |\n| pre | aN, bN, rcN | 1.0rc1 | 최종판보다 앞 |\n| post | .postN | 1.0.post1 | 최종판보다 뒤 |\n| dev | .devN | 1.0.dev1 | 같은 릴리스의 pre보다도 앞 |\n| local | +label | 1.0+cu124 | 인덱스 업로드 불가, 배포판 내부 빌드 표시 |\n\n- SemVer(MAJOR.MINOR.PATCH)는 \"MAJOR가 바뀌면 깨진다\"는 약속이다. PEP 440은 약속을 강제하지 않는다. 그래서 프로젝트마다 SemVer, CalVer(예: pip 24.0), 또는 0ver를 고를 수 있다.\n- 지정자 ~=1.4.2는 >=1.4.2, ==1.4.*와 같다. 사전 릴리스는 명시하지 않으면 매칭에서 빠진다.\n\n~~~python\nfrom packaging.version import Version            # pytest 의존성으로 설치돼 있음\nfrom packaging.specifiers import SpecifierSet\n\nvs = ['1.0', '1.0.post1', '1.0rc1', '1.0.dev1', '1.0a1', '1.0b2', '1!0.5', '1.0+local.7']\nprint(sorted(vs, key=Version))\n# → ['1.0.dev1', '1.0a1', '1.0b2', '1.0rc1', '1.0', '1.0+local.7', '1.0.post1', '1!0.5']\nprint(Version('1.0') == Version('1.0.0'))           # → True\nprint(Version('1.0-alpha.2'), Version('2.0.0-beta.1'))   # → 1.0a2 2.0.0b1 (정규화)\nprint(Version('1.0.0-beta+exp.sha.5114f85'))       # → 1.0.0b0+exp.sha.5114f85 (SemVer 빌드 메타 → local)\nprint([v for v in ['1.4.1', '1.4.2', '1.4.9', '1.5.0'] if v in SpecifierSet('~=1.4.2')])  # → ['1.4.2', '1.4.9']\nprint('1.1rc1' in SpecifierSet('>=1.0'))            # → False (사전 릴리스 기본 제외)\nprint(SpecifierSet('>=1.0').contains('1.1rc1', prereleases=True))  # → True\n~~~\n\n## 3. PEP 602 — 연간 릴리스와 5년 지원\n- 개발 약 17개월: 앞 5개월은 직전 버전의 베타·RC와 겹치는 무버전 기간 → 알파 7개월 → 베타1(5월 초, 기능 동결) → 베타 4회 → RC 2개월 → 10월 최종.\n- 지원: 3.13부터 버그픽스 2년(두 달마다 바이너리) + 보안 전용 3년(소스만). 3.9~3.12는 1.5년 + 3.5년.\n- 기능 동결이 5월이라는 점이 실무에서 중요하다. 라이브러리 유지보수자는 5월 베타1부터 CI에 다음 버전을 넣어야 10월 출시일에 휠이 준비된다.\n\n~~~python\nfrom datetime import date\n\n# devguide.python.org/versions 기준 최초 출시일\nREL = {'3.10': date(2021, 10, 4), '3.11': date(2022, 10, 24), '3.12': date(2023, 10, 2),\n       '3.13': date(2024, 10, 7), '3.14': date(2025, 10, 7), '3.15': date(2026, 10, 9)}\n\ndef add_months(d, m):\n    y, mo = divmod(d.month - 1 + m, 12)\n    return date(d.year + y, mo + 1, 1)\n\ndef phase(ver, today):\n    r = REL[ver]\n    bugfix = 24 if int(ver.split('.')[1]) >= 13 else 18   # 3.13부터 2년\n    if today < add_months(r, bugfix):\n        return 'bugfix'\n    return 'security' if today < add_months(r, 60) else 'end-of-life'\n\ntoday = date(2026, 12, 21)\nfor v in REL:\n    print(v, phase(v, today))\n# → 3.10 end-of-life / 3.11 security / 3.12 security / 3.13 security / 3.14 bugfix / 3.15 bugfix\nassert phase('3.13', today) == 'security' and phase('3.10', today) == 'end-of-life'\n~~~\n\n## 4. PEP 387 폐기 정책과 경고 기계장치\n- 제거 전 최소 2개 마이너 버전 경고, 5년을 선호. soft deprecation은 경고 없음(예: 3.15에서 re.match가 soft deprecated, re.prefixmatch 추가).\n- DeprecationWarning은 기본 필터상 __main__에서 발생한 것만 보인다(PEP 565, 3.7). 라이브러리 내부 경고는 숨겨지므로 CI에서 -W error::DeprecationWarning을 켜야 다음 제거를 미리 본다.\n- warnings.deprecated 데코레이터(PEP 702, 3.13)는 런타임 경고와 타입 검사기 경고를 한 번에 낸다.\n\n~~~python\nimport warnings\nfrom warnings import deprecated      # PEP 702, 3.13+\n\n@deprecated('old_api()는 2.0에서 제거 예정 — new_api()를 쓰세요')\ndef old_api():\n    return 42\n\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter('always')\n    old_api()\nprint(w[0].category.__name__, '|', w[0].message)\n# → DeprecationWarning | old_api()는 2.0에서 제거 예정 — new_api()를 쓰세요\n\nwith warnings.catch_warnings():\n    warnings.simplefilter('error', DeprecationWarning)   # CI의 -W error 와 같은 효과\n    try:\n        old_api()\n    except DeprecationWarning as e:\n        print('CI 실패:', e)          # → CI 실패: old_api()는 2.0에서 제거 예정 — new_api()를 쓰세요\n~~~\n\n## 5. 업그레이드 전략 — 2→3의 교훈\n- 3.0(2008.12.3)부터 2.7 EOL(2020.1.1)까지 약 12년 공존. 원인: bytes/str 분리는 의미 변경이라 기계 변환(2to3)이 못 잡았고, 라이브러리가 먼저 움직이지 않으면 앱이 못 움직이는 의존성 교착이 생겼다.\n- 이후 원칙: 큰 단절 대신 매년 작은 변경 + 예고된 폐기. 실무 전략은 ① 새 버전 베타에서 테스트 시작 ② 경고를 오류로 바꿔 폐기 API 제거 ③ 의존성의 휠 가용성 확인(특히 C 확장) ④ 런타임 이미지 교체는 x.y.1~2 이후로 잡는 보수적 운용.\n\n## 6. CI 매트릭스 설계\n~~~yaml\nstrategy:\n  fail-fast: false\n  matrix:\n    python: [\"3.11\", \"3.12\", \"3.13\", \"3.14\", \"3.15\"]\n    include:\n      - python: \"3.14t\"          # free-threaded 빌드\n      - python: \"3.16-dev\"\n        experimental: true       # 알파·베타는 실패 허용\ncontinue-on-error: ${{ matrix.experimental == true }}\n~~~\n- requires-python 하한은 실제 테스트하는 최저 버전과 일치시켜야 한다. 하한만 올리고 상한(<4)은 걸지 않는 것이 관례(상한은 해석기 업그레이드를 막는다).\n\n## 7. 버전별 변화·최신 동향\n- PEP 2026(3.YY 캘린더 버전, 3.15 대신 3.26)은 기각 — 3.15, 3.16 번호가 그대로 이어진다.\n- PEP 761: 3.14부터 공식 릴리스의 PGP 서명 중단, Sigstore 검증으로 일원화.\n- 3.13부터 버그픽스 기간 2년. 3.14부터 free-threaded 빌드 공식 지원(PEP 779) → 매트릭스에 t 축이 생겼다. 3.15는 free-threaded용 안정 ABI(abi3t, PEP 803 등)를 도입해 C 확장 배포 축이 줄어들 전망.\n\n> 기술사 포인트: \"PEP 440 = 정렬 문법, SemVer = 호환성 약속, PEP 602 = 런타임 일정, PEP 387 = 제거 규칙\"으로 층위를 나눠 쓰고, 지원 기간(2+3년)과 기능 동결 5월을 수치로 박으면 답안이 선명해진다.",
 "sum": "패키지 버전은 PEP 440(정렬 문법: dev < a < b < rc < 최종 < post, epoch·local)으로, 런타임은 PEP 602 연간 주기(10월 출시, 5월 기능 동결, 3.13부터 2년 버그픽스 + 3년 보안)로 관리된다. 제거는 PEP 387에 따라 최소 2개 버전 경고 후에만 가능하며, CI는 지원 전 버전 + 다음 베타 + free-threaded 축 + 경고-오류화로 이 일정을 선제적으로 따라간다.",
 "essay": {
  "q": "파이썬 생태계의 버전 관리에 대하여 가. PEP 440 버전 체계와 SemVer의 차이 나. PEP 602 연간 릴리스 주기와 지원 기간, PEP 387 폐기 정책 다. 파이썬 2→3 전환의 교훈을 반영한 조직의 런타임 업그레이드 전략과 CI 매트릭스 설계를 설명하시오.",
  "intro": "런타임(PEP 602·387)과 패키지(PEP 440) 두 층위의 버전 정책이 예측 가능한 업그레이드를 가능하게 한다는 관점 제시",
  "body": [
   "PEP 440 구조(epoch·pre·post·dev·local)와 정렬 규칙, SemVer는 호환성 약속이라는 차이, ~= 지정자",
   "PEP 602: 17개월 개발, 5월 베타1 기능 동결, 10월 출시, 3.13부터 2년 버그픽스 + 3년 보안, 2026.12 지원 현황",
   "PEP 387: 최소 2개 버전 경고·5년 선호·soft deprecation, DeprecationWarning 기본 필터(PEP 565)와 warnings.deprecated(PEP 702)",
   "2→3 교훈(12년 공존, 의미 변경, 의존성 교착)과 업그레이드 절차, CI 매트릭스(전 지원 버전 + 베타 + 3.14t + -W error)"
  ],
  "concl": "버전 정책은 문서가 아니라 CI로 집행될 때 의미가 있으며, 연간 주기에 맞춘 상시 업그레이드 체계가 대규모 단절 비용을 없앤다는 견해",
  "kw": [
   "PEP 440",
   "SemVer",
   "PEP 602",
   "기능 동결",
   "5년",
   "PEP 387",
   "DeprecationWarning",
   "requires-python",
   "free-threaded"
  ]
 },
 "rel": [
  "eg-packaging",
  "eg-env",
  "eg-quality"
 ]
},
{
 "id": "eg-security",
 "s": "eg",
 "area": "보안·응용",
 "title": "파이썬 보안 코딩",
 "kw": [
  "eval/pickle 역직렬화",
  "명령 인젝션",
  "SQL 파라미터 바인딩",
  "경로 조작",
  "secrets",
  "scrypt/argon2",
  "공급망(Trusted Publishing·SBOM)",
  "감사 훅(PEP 578)"
 ],
 "cues": [
  [
   "pickle·eval·yaml.load가 위험한 이유와 대안은?",
   "pickle은 __reduce__가 돌려준 (호출가능객체, 인자)를 역직렬화 중 그대로 호출하므로 데이터가 곧 코드다. eval/exec는 문자열을 실행하고, PyYAML의 yaml.load(전체 로더)는 임의 객체 생성 태그를 허용한다. 대안: 신뢰 경계 밖 데이터는 json·ast.literal_eval·yaml.safe_load, pickle이 꼭 필요하면 HMAC 서명 검증 + find_class 허용 목록 Unpickler."
  ],
  [
   "subprocess의 shell=True는 왜 위험하고 어떻게 막는가?",
   "shell=True면 문자열이 /bin/sh로 해석되어 ; | $() 같은 메타문자로 명령이 이어 붙는다. 대책: ① 인자 리스트로 전달하고 shell=False(기본) 유지 → execve로 셸 해석 없음 ② 셸이 불가피하면 shlex.quote ③ 실행 파일은 절대경로·허용 목록 ④ 사용자 입력이 옵션으로 해석되지 않게 -- 구분자 사용."
  ],
  [
   "SQL 인젝션 방어와 t-string(PEP 750)의 역할은?",
   "값을 SQL 문자열에 이어 붙이지 말고 플레이스홀더(?·%s)로 바인딩해 드라이버가 값과 구문을 분리하게 한다. 3.14의 t-string은 Template 객체로 정적 문자열과 Interpolation을 런타임에 구분해 주므로, 라이브러리가 보간 위치를 자동으로 플레이스홀더로 바꿀 수 있다. 다만 t-string 자체가 안전을 보장하지는 않고 처리 함수가 안전해야 한다."
  ],
  [
   "secrets와 random의 차이, 비밀번호는 어떻게 저장하는가?",
   "random은 메르센 트위스터(MT19937)로 재현 가능하며 출력 624개 워드로 내부 상태 복원이 가능해 예측된다. secrets는 OS CSPRNG(os.urandom) 기반이라 토큰·세션키에 쓴다. 비밀번호는 빠른 해시(SHA-256) 금지, 느리고 메모리 집약적인 KDF(argon2id·scrypt·bcrypt, 최소 PBKDF2) + 사용자별 솔트로 저장하고 hmac.compare_digest로 상수 시간 비교."
  ],
  [
   "파이썬 공급망 공격 유형과 대응 수단은?",
   "유형: 타이포스쿼팅(이름 오타), 의존성 혼동(--extra-index-url로 사내 이름을 공개 인덱스가 가로챔), 계정 탈취, 빌드 시스템 오염. 대응: 해시 고정 잠금 파일(--require-hashes, pylock.toml), 단일 인덱스·프록시 미러, PyPI Trusted Publishing(2023.4, OIDC 단기 토큰), PEP 740 디지털 증명(PyPI 2024.11 지원), PEP 770 휠 내 SBOM(.dist-info/sboms), pip-audit 취약점 검사."
  ],
  [
   "감사 훅(PEP 578)은 무엇이고 한계는?",
   "3.8에서 도입. 런타임이 open, exec, import, subprocess.Popen, socket.connect 같은 민감 동작마다 sys.audit 이벤트를 올리고, sys.addaudithook으로 등록한 훅이 기록하거나 예외로 차단한다. 훅은 제거할 수 없다. 그러나 샌드박스가 아니다: 같은 프로세스의 코드가 ctypes 등으로 우회할 수 있으므로 탐지·로깅(EDR 연동) 용도로 쓰고 격리는 OS 수준(컨테이너, seccomp)에서 해야 한다."
  ]
 ],
 "notes": "## 1. 개념 — 신뢰 경계와 위험한 해석기(sink)\n- 보안 결함 대부분은 신뢰할 수 없는 데이터가 해석기에 닿는 지점에서 생긴다.\n| 해석기(sink) | 위험 | 안전한 대안 |\n|---|---|---|\n| eval/exec | 임의 코드 실행 | ast.literal_eval, 전용 파서 |\n| pickle/shelve/marshal | 역직렬화 중 임의 호출 | json, msgpack, 서명 + 허용 목록 |\n| yaml.load(전체 로더) | 임의 객체 생성 | yaml.safe_load |\n| subprocess(shell=True), os.system | 명령 인젝션 | 인자 리스트, shlex.quote |\n| SQL 문자열 조립 | SQL 인젝션 | 파라미터 바인딩, ORM |\n| open(base + user) | 경로 조작 | resolve + is_relative_to |\n| tarfile/zipfile 추출 | 디렉터리 밖 쓰기(zip slip) | filter='data'(3.14 기본) |\n| random | 토큰 예측 | secrets |\n\n## 2. 코드 실행 계열 — 데이터가 곧 코드\n- pickle은 객체를 \"재구성 명령\"으로 직렬화한다. __reduce__가 반환한 (callable, args)를 loads가 호출하므로 pickle 파일 = 작은 프로그램. ML 모델 파일(.pkl)이 대표 공격 경로라 safetensors 같은 비실행 포맷이 확산됐다.\n\n~~~python\nimport ast, io, pickle\n\nclass Evil:\n    def __reduce__(self):                 # 실제 공격이면 os.system 등\n        return (print, ('!! 역직렬화 중 임의 함수 호출됨',))\n\npayload = pickle.dumps(Evil())\npickle.loads(payload)                     # → !! 역직렬화 중 임의 함수 호출됨\n\nclass SafeUnpickler(pickle.Unpickler):\n    ALLOWED = {('builtins', 'list'), ('builtins', 'dict')}\n    def find_class(self, module, name):\n        if (module, name) in self.ALLOWED:\n            return super().find_class(module, name)\n        raise pickle.UnpicklingError(f'금지된 전역: {module}.{name}')\n\ntry:\n    SafeUnpickler(io.BytesIO(payload)).load()\nexcept pickle.UnpicklingError as e:\n    print(e)                              # → 금지된 전역: builtins.print\n\nprint(ast.literal_eval(\"{'a': [1, 2.5, None]}\"))   # → {'a': [1, 2.5, None]}\ntry:\n    ast.literal_eval(\"__import__('os').getcwd()\")\nexcept ValueError as e:\n    print('literal_eval 거부:', type(e).__name__)   # → literal_eval 거부: ValueError\n~~~\n\n## 3. 인젝션 — 구문과 값을 분리하라\n- 명령: subprocess.run(['grep', '--', pattern, path])처럼 리스트로 넘기면 execve에 인자 배열이 그대로 가서 셸 해석이 없다.\n- SQL: 플레이스홀더 바인딩이면 값은 파싱 후 결합되어 구문이 될 수 없다. t-string(PEP 750, 3.14)은 보간 위치를 런타임에 알려 줘 \"문자열처럼 쓰지만 바인딩되는\" API를 만들 수 있다.\n\n~~~python\n# Python 3.14\nimport sqlite3\nfrom string.templatelib import Interpolation, Template\n\ndb = sqlite3.connect(':memory:')\ndb.execute('CREATE TABLE users(name TEXT, role TEXT)')\ndb.executemany('INSERT INTO users VALUES (?, ?)', [('kim', 'admin'), ('lee', 'user')])\nevil = \"x' OR '1'='1\"\n\nprint('조립:', db.execute(f\"SELECT name FROM users WHERE name = '{evil}'\").fetchall())\n# → 조립: [('kim',), ('lee',)]   ← 전부 유출\nprint('바인딩:', db.execute('SELECT name FROM users WHERE name = ?', (evil,)).fetchall())\n# → 바인딩: []\n\ndef sql(t: Template):\n    parts, params = [], []\n    for item in t:                         # str 과 Interpolation 이 순서대로 나온다\n        if isinstance(item, Interpolation):\n            parts.append('?'); params.append(item.value)\n        else:\n            parts.append(item)\n    return ''.join(parts), params\n\nq, p = sql(t\"SELECT name FROM users WHERE name = {evil}\")\nprint(q, p)              # → SELECT name FROM users WHERE name = ? [\"x' OR '1'='1\"]\nprint('t-string:', db.execute(q, p).fetchall())   # → t-string: []\n~~~\n\n## 4. 경로 조작과 아카이브\n- base / user_path에서 user_path가 절대경로면 base가 통째로 무시되고, ..은 위로 올라간다. resolve()로 심볼릭 링크와 ..을 정규화한 뒤 is_relative_to(3.9)로 포함 여부를 검사한다.\n- tarfile 추출 필터(PEP 706, 3.12 도입)는 3.14부터 기본값이 'data'로 바뀌어 절대경로·디렉터리 밖 링크를 거부한다. 구버전 호환 코드는 filter='data'를 명시하라.\n\n~~~python\nimport io, tarfile, tempfile\nfrom pathlib import Path\n\ndef safe_join(base: Path, user_path: str) -> Path:\n    target = (base / user_path).resolve()\n    if not target.is_relative_to(base.resolve()):\n        raise PermissionError(f'기준 디렉터리 밖: {user_path}')\n    return target\n\nwith tempfile.TemporaryDirectory() as d:\n    base = Path(d)\n    print(safe_join(base, 'reports/a.txt').relative_to(base.resolve()))  # → reports/a.txt\n    for bad in ['../../etc/passwd', '/etc/passwd']:\n        try:\n            safe_join(base, bad)\n        except PermissionError as e:\n            print(e)      # → 기준 디렉터리 밖: ../../etc/passwd / 기준 디렉터리 밖: /etc/passwd\n    buf = io.BytesIO()\n    with tarfile.open(fileobj=buf, mode='w') as t:          # 악성 아카이브 생성\n        info = tarfile.TarInfo('../evil.txt'); info.size = 4\n        t.addfile(info, io.BytesIO(b'pwn!'))\n    buf.seek(0)\n    with tarfile.open(fileobj=buf) as t:\n        try:\n            t.extractall(base / 'out', filter='data')\n        except tarfile.FilterError as e:\n            print(type(e).__name__)                          # → OutsideDestinationError\n~~~\n\n## 5. 비밀값·암호와 감사 훅\n- 토큰은 secrets(OS CSPRNG), 비밀번호는 argon2id(argon2-cffi)·bcrypt 또는 표준 hashlib.scrypt + 솔트, 비교는 hmac.compare_digest.\n- 감사 훅은 제거 불가지만 같은 프로세스 코드가 우회할 수 있어 샌드박스가 아니다(탐지·로깅용).\n\n~~~python\nimport hashlib, hmac, os, secrets, sys\n\nprint(len(secrets.token_urlsafe(32)))      # → 43 (32바이트를 base64url로)\n\ndef hash_pw(pw, salt=None):\n    salt = salt or secrets.token_bytes(16)\n    return salt, hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)\n\ndef verify(pw, salt, dk):\n    return hmac.compare_digest(hash_pw(pw, salt)[1], dk)\n\nsalt, dk = hash_pw('correct horse')\nprint(verify('correct horse', salt, dk), verify('wrong', salt, dk))   # → True False\n\nseen = []\ndef hook(event, args):\n    if event == 'os.system':\n        raise RuntimeError(f'차단: {event} {args[0]!r}')\n    if event in ('exec', 'compile'):\n        seen.append(event)\nsys.addaudithook(hook)                      # 한 번 등록하면 제거할 수 없음\n\nexec('x = 1 + 1')\nprint(sorted(set(seen)))                    # → ['compile', 'exec']\ntry:\n    os.system('echo hacked')\nexcept RuntimeError as e:\n    print(e)                                # → 차단: os.system b'echo hacked'\n~~~\n\n## 6. 공급망 보안\n| 위협 | 내용 | 대응 |\n|---|---|---|\n| 타이포스쿼팅 | requets 같은 오타 이름 | 잠금 파일, 리뷰, 사내 프록시 허용 목록 |\n| 의존성 혼동 | --extra-index-url 사용 시 공개 인덱스의 동명 고버전이 선택됨 | 단일 인덱스, uv의 index 우선순위 설정 |\n| 계정·토큰 탈취 | 장기 API 토큰 유출 | Trusted Publishing(OIDC 단기 토큰), 2FA |\n| 빌드 오염 | 배포물이 소스와 다름 | PEP 740 증명(출처·빌드 정보), 재현 빌드 |\n| 알려진 취약점 | CVE 포함 버전 | pip-audit, SBOM(PEP 770) |\n\n~~~bash\npip install --require-hashes -r requirements.txt   # 해시 불일치 시 설치 거부\npip-audit -r requirements.txt                      # PyPI·OSV 취약점 DB 대조\n~~~\n\n## 7. 버전별 변화·최신 동향\n- 3.8 감사 훅(PEP 578) → 3.12 tarfile 추출 필터(PEP 706) → 3.14 필터 기본값 'data', HACL* 검증 HMAC 내장 구현, t-string(PEP 750), PGP 서명 중단(PEP 761).\n- PyPI: Trusted Publishers(2023.4.20), 업로드 2FA 강제(2023.6.1), 디지털 증명 지원(2024.11.14, PEP 740). PEP 751 pylock.toml(2025.3 승인), PEP 770 SBOM(2025.4 승인).\n\n> 기술사 포인트: \"신뢰 경계 → 해석기(sink) → 구문·값 분리\" 프레임으로 인젝션·역직렬화·경로 조작을 한 표로 묶고, 공급망은 \"누가 만들었나(Trusted Publishing·증명) / 무엇이 들었나(SBOM) / 알려진 결함(pip-audit)\" 3축으로 쓰면 구조가 선다.",
 "sum": "파이썬 보안의 핵심은 신뢰할 수 없는 데이터가 eval·pickle·셸·SQL·파일 경로 같은 해석기에 닿지 않게 하고, 닿아야 한다면 구문과 값을 분리(인자 리스트, 파라미터 바인딩, t-string 처리기, resolve 검사)하는 것이다. 비밀값은 secrets와 느린 KDF(argon2id·scrypt)로, 공급망은 해시 고정·Trusted Publishing·PEP 740 증명·SBOM·pip-audit로, 런타임 관측은 감사 훅(PEP 578)으로 보강한다.",
 "essay": {
  "q": "파이썬 애플리케이션 보안에 대하여 가. 역직렬화(pickle)·eval·명령/SQL 인젝션의 원리와 방어 기법 나. 비밀번호·토큰 등 비밀값 처리 원칙 다. 파이썬 패키지 공급망 공격 유형과 PyPI·표준(PEP)의 대응 체계를 설명하시오.",
  "intro": "동적 언어인 파이썬은 해석기가 많아 신뢰 경계 관리가 보안의 본질이라는 관점 제시",
  "body": [
   "pickle __reduce__ 원리와 허용 목록 Unpickler·json 대안, eval→ast.literal_eval, yaml.safe_load",
   "명령 인젝션(shell=True vs 인자 리스트), SQL 파라미터 바인딩과 t-string(PEP 750), 경로 조작(resolve·is_relative_to)·tarfile data 필터",
   "secrets vs random(MT19937 예측성), argon2id·scrypt·솔트·compare_digest",
   "타이포스쿼팅·의존성 혼동·토큰 탈취와 Trusted Publishing·PEP 740 증명·PEP 770 SBOM·해시 고정·pip-audit, 감사 훅(PEP 578)의 탐지 역할"
  ],
  "concl": "보안은 개별 함수 금지 목록이 아니라 신뢰 경계 설계와 공급망 출처 검증을 개발 파이프라인에 내장하는 문제라는 견해",
  "kw": [
   "pickle",
   "__reduce__",
   "shell=True",
   "파라미터 바인딩",
   "t-string",
   "secrets",
   "argon2",
   "Trusted Publishing",
   "SBOM"
  ]
 },
 "rel": [
  "rt-serialization",
  "eg-packaging",
  "lc-strings"
 ]
},
{
 "id": "eg-web",
 "s": "eg",
 "area": "보안·응용",
 "title": "웹·서비스 개발 아키텍처",
 "kw": [
  "WSGI(PEP 3333)",
  "ASGI",
  "Gunicorn·Uvicorn",
  "Django·Flask·FastAPI",
  "Pydantic",
  "SQLAlchemy",
  "백그라운드 작업 큐",
  "이벤트 루프 블로킹"
 ],
 "cues": [
  [
   "WSGI의 인터페이스와 구조적 한계는?",
   "PEP 3333(2010, PEP 333의 파이썬 3 개정): app(environ, start_response)가 바이트 청크 이터러블을 반환하는 동기 호출 규약. 서버와 프레임워크를 분리해 미들웨어 합성을 가능하게 했다. 한계: 요청 하나가 워커(스레드·프로세스) 하나를 점유하는 1요청-1호출 모델이라 웹소켓·SSE·장기 연결, 대기 중 동시성에 약하다."
  ],
  [
   "ASGI는 WSGI와 무엇이 다른가?",
   "async def app(scope, receive, send) 규약. scope는 연결 정보(type=http/websocket/lifespan), receive/send는 이벤트 메시지를 주고받는 비동기 채널이다. 연결 수명 전체를 하나의 코루틴이 다루므로 웹소켓·스트리밍·lifespan(시작/종료 훅)이 가능하다. PEP가 아니라 Django 프로젝트(asgiref)가 관리하는 사양이며 현재 버전 3.0."
  ],
  [
   "Gunicorn과 Uvicorn의 실행 모델은?",
   "Gunicorn: pre-fork 마스터가 워커 프로세스를 관리(sync·gthread 워커), WSGI용, 워커 수 경험칙 2×코어+1. Uvicorn: ASGI 서버, uvloop·httptools 기반 단일 이벤트 루프 프로세스, --workers로 다중 프로세스. 운영에서는 Gunicorn 마스터 + Uvicorn 워커 클래스 조합이나 컨테이너당 1프로세스 + 오케스트레이터 수평 확장을 쓴다."
  ],
  [
   "Django·Flask·FastAPI는 언제 고르는가?",
   "Django: ORM·관리자·인증·마이그레이션 일체형, 6.0(2025.12)에서 CSP·템플릿 partial·Background Tasks 추가, LTS는 5.2(다음 6.2 LTS 2027.4 예정) → 데이터 중심 업무 시스템. Flask: WSGI 마이크로 프레임워크, 조합 자유 → 소규모·레거시. FastAPI: Starlette(ASGI) + Pydantic, 타입 힌트로 검증·직렬화·OpenAPI 자동 생성 → API 서버·ML 서빙."
  ],
  [
   "Pydantic v2는 어떻게 동작하며 왜 빠른가?",
   "모델 클래스 정의 시 타입 힌트를 core schema로 컴파일하고, Rust로 작성된 pydantic-core가 검증·직렬화를 수행한다. 기본은 lax 모드라 \"42\"를 int 42로 변환하고, strict 모드는 타입 불일치를 거부한다. model_validate(입력 검증)와 model_dump(_json)(출력 직렬화)가 분리되고 model_json_schema로 OpenAPI 스키마를 만든다."
  ],
  [
   "async 웹 서비스의 대표적 성능 함정과 확장 전략은?",
   "함정: async 핸들러 안의 동기 블로킹 호출(time.sleep, 동기 DB 드라이버, requests)이 이벤트 루프 전체를 멈춘다 → asyncio.to_thread/스레드풀로 오프로드하거나 비동기 드라이버 사용. 그 외 ORM N+1 쿼리, 커넥션 풀 고갈. 확장: 무상태 앱 + 수평 확장, 캐시(Redis), 무거운 작업은 큐(Celery·RQ·Dramatiq, Django Tasks)로 비동기화, DB 읽기 복제."
  ]
 ],
 "notes": "## 1. 개념 — 계층 분리\n- 요청 경로: 클라이언트 → 리버스 프록시(TLS 종료·정적 파일) → 앱 서버(Gunicorn·Uvicorn) → 규약(WSGI·ASGI) → 프레임워크 → 앱 코드 → ORM·드라이버 → DB.\n- 규약 덕분에 서버와 프레임워크를 독립적으로 교체할 수 있다. 이것이 파이썬 웹 생태계의 핵심 설계 판단이다.\n\n## 2. WSGI — 동기 호출 규약(PEP 3333)\n- app(environ, start_response): environ은 CGI 스타일 dict, start_response로 상태·헤더를 알리고 바이트 이터러블을 반환. 미들웨어는 \"앱을 감싸는 앱\"이다.\n\n~~~python\nimport json, time\nfrom wsgiref.util import setup_testing_defaults\nfrom wsgiref.validate import validator\n\ndef app(environ, start_response):\n    body = json.dumps({'path': environ['PATH_INFO'], 'method': environ['REQUEST_METHOD']}).encode()\n    start_response('200 OK', [('Content-Type', 'application/json'),\n                              ('Content-Length', str(len(body)))])\n    return [body]\n\ndef timing(inner):                       # 미들웨어 = 앱을 감싸는 앱\n    def wrapped(environ, start_response):\n        t = time.perf_counter()\n        def sr(status, headers, exc_info=None):\n            headers.append(('X-Elapsed-ms', f'{(time.perf_counter() - t) * 1000:.0f}'))\n            return start_response(status, headers, exc_info)\n        return inner(environ, sr)\n    return wrapped\n\nenviron = {'QUERY_STRING': ''}\nsetup_testing_defaults(environ)          # 서버 없이 environ 구성\nenviron['PATH_INFO'] = '/health'\ngot = {}\ndef start_response(status, headers, exc_info=None):\n    got.update(status=status, headers=dict(headers))\n    return lambda data: None\n\nresult = validator(timing(app))(environ, start_response)   # PEP 3333 준수 검사\nbody = b''.join(result); result.close()\nprint(got['status'], body)    # → 200 OK b'{\"path\": \"/health\", \"method\": \"GET\"}'\nprint('X-Elapsed-ms' in got['headers'])   # → True\n~~~\n\n## 3. ASGI — 연결 수명 전체를 다루는 비동기 규약\n- async def app(scope, receive, send). HTTP 본문도 http.request 이벤트 여러 개(more_body)로 나뉘어 온다. lifespan 스코프로 DB 풀 생성·정리 같은 시작/종료 처리를 한다.\n\n~~~python\nimport asyncio, json\n\nasync def app(scope, receive, send):\n    assert scope['type'] == 'http'\n    body = b''\n    while True:                               # 본문은 청크 이벤트로 도착\n        msg = await receive()\n        body += msg.get('body', b'')\n        if not msg.get('more_body'):\n            break\n    resp = json.dumps({'echo': body.decode(), 'path': scope['path']}).encode()\n    await send({'type': 'http.response.start', 'status': 200,\n                'headers': [(b'content-type', b'application/json')]})\n    await send({'type': 'http.response.body', 'body': resp})\n\nasync def main():\n    chunks = [{'type': 'http.request', 'body': b'hel', 'more_body': True},\n              {'type': 'http.request', 'body': b'lo', 'more_body': False}]\n    sent = []\n    async def receive(): return chunks.pop(0)\n    async def send(m): sent.append(m)\n    scope = {'type': 'http', 'asgi': {'version': '3.0'}, 'http_version': '1.1',\n             'method': 'POST', 'path': '/echo', 'headers': []}\n    await app(scope, receive, send)            # 서버 대신 직접 호출\n    print(sent[0]['status'], sent[1]['body'])  # → 200 b'{\"echo\": \"hello\", \"path\": \"/echo\"}'\n\nasyncio.run(main())\n~~~\n\n## 4. 서버·프레임워크 비교\n| 구분 | Gunicorn | Uvicorn | Django | Flask | FastAPI |\n|---|---|---|---|---|---|\n| 역할 | WSGI 서버 | ASGI 서버 | 풀스택 | 마이크로 | API |\n| 동시성 | pre-fork 프로세스(+스레드) | 이벤트 루프(uvloop) | WSGI/ASGI 둘 다 | WSGI 중심 | ASGI(Starlette) |\n| 검증·스키마 | - | - | Form·DRF | 확장 | Pydantic·OpenAPI 자동 |\n| 강점 | 안정·워커 관리 | 웹소켓·스트리밍 | ORM·관리자·인증 | 단순·자유 | 타입 기반 생산성 |\n\n## 5. 데이터 계층 — Pydantic과 SQLAlchemy\n- Pydantic v2: 타입 힌트 → core schema 컴파일 → Rust(pydantic-core)가 검증. 경계(HTTP 입력·설정·외부 API 응답)에서 \"파싱하라, 검증만 하지 말라\".\n- SQLAlchemy 2.0(2023): Core(SQL 표현식)와 ORM(Unit of Work·identity map), 2.0 스타일 select(), AsyncSession. ORM의 대표 함정은 지연 로딩이 만드는 N+1 쿼리 → selectinload·joinedload로 즉시 로딩.\n\n~~~python\nfrom pydantic import BaseModel, Field, ValidationError\n\nclass Order(BaseModel):\n    order_id: int\n    email: str = Field(pattern=r'^[^@]+@[^@]+$')\n    qty: int = Field(gt=0, le=100)\n    tags: list[str] = []\n\no = Order.model_validate({'order_id': '42', 'email': 'a@b.c', 'qty': 3})\nprint(o.order_id, type(o.order_id).__name__)   # → 42 int  (lax 모드: 문자열 → int)\nprint(o.model_dump_json())   # → {\"order_id\":42,\"email\":\"a@b.c\",\"qty\":3,\"tags\":[]}\ntry:\n    Order.model_validate({'order_id': 'x', 'email': 'nope', 'qty': 0})\nexcept ValidationError as e:\n    print(e.error_count(), [err['loc'][0] for err in e.errors()])  # → 3 ['order_id', 'email', 'qty']\ntry:\n    Order.model_validate({'order_id': '42', 'email': 'a@b.c', 'qty': 3}, strict=True)\nexcept ValidationError as e:\n    print('strict:', e.errors()[0]['type'])    # → strict: int_type\nprint(list(Order.model_json_schema()['properties']))   # → ['order_id', 'email', 'qty', 'tags']\n~~~\n\n## 6. 성능·확장 — 이벤트 루프를 막지 마라\n- async의 이득은 \"대기 중 다른 요청 처리\"다. 핸들러 안의 동기 블로킹은 루프 전체를 멈춰 동시성을 1로 만든다.\n\n~~~python\nimport asyncio, time\n\nasync def blocking():  time.sleep(0.2)                       # 루프 정지\nasync def offload():   await asyncio.to_thread(time.sleep, 0.2)\nasync def native():    await asyncio.sleep(0.2)\n\nasync def bench(h, n=5):\n    t = time.perf_counter()\n    await asyncio.gather(*(h() for _ in range(n)))\n    return time.perf_counter() - t\n\nasync def main():\n    r = {h.__name__: await bench(h) for h in (blocking, offload, native)}\n    for k, v in r.items():\n        print(f'{k}: {v:.1f}s')      # 예: blocking: 1.0s / offload: 0.2s / native: 0.2s\n    assert r['blocking'] > 0.9 and r['offload'] < 0.6 and r['native'] < 0.6\n\nasyncio.run(main())\n~~~\n- 확장 전략: 무상태 앱 + 수평 확장, 세션·캐시는 Redis, 무거운 작업은 큐(Celery·RQ·Dramatiq, Django 6.0 Background Tasks — 워커는 별도 인프라 필요), DB는 커넥션 풀·읽기 복제·인덱스.\n- 배포: 컨테이너 1프로세스(또는 Gunicorn + Uvicorn 워커), readiness/liveness 프로브, SIGTERM 시 graceful shutdown, 워커 수는 실측으로 결정.\n\n## 7. 버전별 변화·최신 동향\n- Django 6.0(2025.12.3, 파이썬 3.12~3.14 지원): 내장 CSP, 템플릿 partial, Background Tasks 프레임워크. 2026.12 현재 최신 6.1, LTS는 5.2(확장 지원 2028.4), 6.2 LTS 2027.4 예정.\n- free-threaded 파이썬(3.14 공식 지원)은 스레드 워커 모델(gthread 등)의 CPU 병렬성을 열어 프로세스당 메모리 복제 비용을 줄일 수 있다. 다만 C 확장 의존성의 free-threading 지원 여부를 먼저 확인해야 한다.\n\n> 기술사 포인트: \"서버 ↔ 규약(WSGI/ASGI) ↔ 프레임워크\" 3계층 분리와 \"요청-워커 점유 vs 이벤트 루프\" 동시성 모델 차이를 그림처럼 제시하고, 선택 기준을 워크로드(CRUD 업무·API·실시간)로 연결하면 설계 판단 답안이 된다.",
 "sum": "파이썬 웹은 서버(Gunicorn·Uvicorn)와 프레임워크를 WSGI(PEP 3333, 동기 1요청-1호출)·ASGI(scope·receive·send, 연결 수명 전체를 다루는 비동기) 규약으로 분리한 구조다. Django는 일체형 업무 시스템, Flask는 마이크로, FastAPI는 Pydantic 타입 기반 API에 맞고, 성능은 이벤트 루프 블로킹 회피·N+1 제거·큐 비동기화·무상태 수평 확장으로 확보한다.",
 "essay": {
  "q": "파이썬 웹 서비스 아키텍처에 대하여 가. WSGI와 ASGI의 인터페이스·동시성 모델 비교 나. 애플리케이션 서버와 프레임워크(Django, Flask, FastAPI) 선택 기준 다. 대규모 트래픽 대응을 위한 성능·확장·배포 전략을 설명하시오.",
  "intro": "서버와 프레임워크를 규약으로 분리한 계층 구조가 파이썬 웹의 교체 가능성과 진화를 가능하게 했다는 관점 제시",
  "body": [
   "WSGI(PEP 3333) app(environ, start_response)·미들웨어, ASGI scope/receive/send·웹소켓·lifespan, 동시성 모델 차이",
   "Gunicorn pre-fork·워커 수, Uvicorn 이벤트 루프, Django·Flask·FastAPI 비교표와 워크로드별 선택",
   "Pydantic v2(core schema·Rust 검증·lax/strict), SQLAlchemy 2.0과 N+1 문제",
   "이벤트 루프 블로킹 회피(to_thread), 캐시·작업 큐·커넥션 풀, 컨테이너 배포·프로브·graceful shutdown"
  ],
  "concl": "프레임워크 선택보다 동시성 모델과 데이터 경계 검증을 일관되게 설계하는 것이 성능·보안을 좌우한다는 견해",
  "kw": [
   "WSGI",
   "PEP 3333",
   "ASGI",
   "Gunicorn",
   "Uvicorn",
   "이벤트 루프",
   "Pydantic",
   "N+1",
   "작업 큐"
  ]
 },
 "rel": [
  "rt-asyncio",
  "eg-typing",
  "rt-concurrency-choice"
 ]
},
{
 "id": "eg-data",
 "s": "eg",
 "area": "보안·응용",
 "title": "데이터·AI 생태계와 파이썬",
 "kw": [
  "C/CUDA 래핑",
  "버퍼 프로토콜(PEP 3118)",
  "NumPy ndarray",
  "pandas 3.0",
  "Polars·Arrow",
  "PyTorch 스택",
  "재현성",
  "free-threading"
 ],
 "cues": [
  [
   "파이썬이 데이터·AI의 표준 언어가 된 기술적 이유는?",
   "① 글루 언어 구조: 무거운 연산은 C/C++/Fortran/CUDA 커널이 하고 파이썬은 연산 단위로 한 번만 호출하므로 인터프리터 오버헤드가 상각된다 ② 버퍼 프로토콜(PEP 3118)과 NumPy ndarray가 라이브러리 간 공통 메모리 표현이 되었다 ③ C API·Cython·pybind11로 기존 수치 라이브러리 래핑이 쉬웠다 ④ Jupyter 기반 탐색적 작업 흐름과 생태계 네트워크 효과."
  ],
  [
   "NumPy ndarray의 내부 구조와 벡터화가 빠른 이유는?",
   "ndarray = 연속 메모리 버퍼 + dtype + shape + strides(차원별 바이트 보폭). 전치·슬라이싱은 strides만 바꾼 뷰(복사 없음), 불리언·팬시 인덱싱은 복사. 벡터화 연산은 타입이 고정된 연속 메모리를 C 루프(SIMD)로 처리해 원소마다의 박싱·디스패치·참조 카운트 비용을 없앤다. 브로드캐스팅은 길이 1 차원의 stride를 0으로 보아 복사 없이 확장한다."
  ],
  [
   "pandas와 Polars는 무엇이 다른가?",
   "pandas는 NumPy 기반 즉시(eager) 실행·인덱스 중심 API. 3.0(2026.1.21)에서 str dtype 기본(PyArrow 있으면 Arrow 기반), Copy-on-Write 기본, 파이썬 3.11+ 요구. Polars는 Rust로 구현, Arrow 컬럼형 메모리, 표현식 API, 지연(lazy) 실행 시 쿼리 최적화(술어·프로젝션 푸시다운), 기본 멀티스레드. 대용량 ETL은 Polars, 기존 생태계 호환·분석 노트북은 pandas가 유리."
  ],
  [
   "Apache Arrow는 생태계에서 어떤 역할을 하는가?",
   "언어 중립 컬럼형 인메모리 포맷 사양. 같은 메모리 레이아웃을 공유하므로 pandas·Polars·DuckDB·Spark·R 사이에서 직렬화 없이(제로카피) 데이터를 넘길 수 있다. Parquet가 디스크용 컬럼 포맷이라면 Arrow는 메모리용이며, 문자열·null 비트맵을 효율적으로 표현해 pandas object dtype의 한계를 보완한다."
  ],
  [
   "PyTorch 같은 ML 스택은 어떤 계층 구조인가?",
   "파이썬 프런트엔드(nn.Module, 텐서 API) → C++ 텐서 라이브러리(ATen)와 디스패처 → 백엔드 커널(CUDA·cuDNN·CPU). autograd가 연산 그래프를 기록해 역전파한다. torch.compile(2.0)은 TorchDynamo가 PEP 523 프레임 평가 API로 파이썬 바이트코드를 가로채 그래프를 추출하고 Inductor가 Triton·C++ 커널을 생성한다. 즉 파이썬은 \"모델을 기술하는 언어\", 실행은 네이티브."
  ],
  [
   "free-threading은 AI·데이터 워크로드에 어떤 의미가 있나?",
   "3.13 실험 → 3.14 공식 지원(PEP 779). 데이터 로딩·전처리·추론 서빙을 스레드로 병렬화하면 multiprocessing의 프로세스 복제·피클 직렬화·공유 메모리 비용을 피할 수 있다. 단 C 확장이 Py_mod_gil로 GIL 미사용을 선언하지 않으면 임포트 시 GIL이 다시 켜지고, 단일 스레드 성능은 약 5~10% 저하된다. NumPy처럼 이미 연산 중 GIL을 놓는 라이브러리는 이득이 작다."
  ],
  [
   "ML 프로젝트의 재현성과 MLOps 패키징은 어떻게 확보하는가?",
   "① 코드: 잠금 파일(uv.lock, PEP 751 pylock.toml)로 전이 의존성까지 해시 고정 ② 런타임: 파이썬·CUDA·드라이버를 포함한 컨테이너 이미지 다이제스트 고정 ③ 데이터: 버전·해시 지문(DVC, 레이크하우스 스냅샷) ④ 난수: np.random.default_rng(seed)·torch.manual_seed와 결정적 알고리즘 설정 ⑤ 실험 추적(MLflow 등)으로 코드·데이터·하이퍼파라미터·결과를 묶어 기록."
  ]
 ],
 "notes": "## 1. 개념 — 파이썬은 \"지휘자\", 연산은 네이티브\n- 데이터·AI 파이썬 코드의 실행 시간 대부분은 파이썬 바이트코드가 아니라 C/C++/Fortran/CUDA 커널에서 쓰인다. 파이썬은 연산 단위(행렬곱 1회, 데이터프레임 연산 1회)로 커널을 호출하므로 인터프리터 오버헤드가 데이터 크기에 대해 상각된다.\n- 이를 가능하게 한 장치: C API, 버퍼 프로토콜(PEP 3118, 3.0), NumPy ndarray라는 공통 표현, Cython·pybind11·nanobind·PyO3 같은 바인딩 도구.\n\n## 2. NumPy ndarray — 버퍼 + dtype + shape + strides\n- strides는 각 축에서 다음 원소로 가기 위한 바이트 수. 전치(.T)·기본 슬라이싱은 strides만 바꾼 뷰다. 불리언·팬시 인덱싱은 새 버퍼(복사)를 만든다.\n- 브로드캐스팅: 뒤쪽 축부터 맞춰 길이 1인 축을 늘려 쓴다(내부적으로 stride 0). 메모리 복사 없이 (3,4) - (4,) 연산이 된다.\n\n~~~python\nimport numpy as np\n\na = np.arange(12, dtype=np.int64).reshape(3, 4)\nprint(a.shape, a.strides, a.flags['C_CONTIGUOUS'])   # → (3, 4) (32, 8) True\nt = a.T\nprint(t.strides, t.flags['C_CONTIGUOUS'], np.shares_memory(a, t))   # → (8, 32) False True\ns = a[:, 1]           # 기본 슬라이싱 = 뷰\ns[0] = 100\nprint(a[0, 1])        # → 100 (원본이 바뀜)\nf = a[a > 5]          # 불리언 인덱싱 = 복사\nprint(np.shares_memory(a, f))   # → False\ncentered = a - a.mean(axis=0)   # (3,4) - (4,) 브로드캐스팅\nprint(centered.shape, np.allclose(centered.mean(axis=0), 0))   # → (3, 4) True\nb = np.broadcast_to(np.arange(4), (3, 4))\nprint(b.strides)      # → (0, 8)  ← 행 방향 stride 0, 복사 없음\n~~~\n\n~~~python\nimport time\nimport numpy as np\n\nn = 1_000_000\nxs = list(range(n))\narr = np.arange(n, dtype=np.int64)\n\nt = time.perf_counter(); s1 = sum(x * x for x in xs); t1 = time.perf_counter() - t\nt = time.perf_counter(); s2 = int((arr * arr).sum()); t2 = time.perf_counter() - t\nassert s1 == s2 == 333332833333500000\nassert t2 < t1\nprint(f'순수 파이썬 {t1 * 1000:.0f}ms, NumPy {t2 * 1000:.1f}ms')   # 예: 순수 파이썬 30ms, NumPy 4.1ms\n# 차이의 원천: 원소마다 int 객체 생성·참조 카운트·타입 디스패치 vs 고정 dtype 연속 메모리의 C 루프\n~~~\n\n## 3. 데이터프레임 — pandas, Polars, Arrow\n| 구분 | pandas 3.x | Polars | Arrow |\n|---|---|---|---|\n| 정체 | 데이터프레임 라이브러리 | 데이터프레임 라이브러리 | 메모리 포맷 사양 + 라이브러리 |\n| 구현·메모리 | NumPy 기반(+선택적 PyArrow) | Rust, Arrow 컬럼형 | 컬럼형, null 비트맵 |\n| 실행 | 즉시(eager) | eager + lazy(쿼리 최적화) | - |\n| 병렬성 | 대부분 단일 스레드 | 기본 멀티스레드 | - |\n| 강점 | 생태계·호환성 | 대용량 ETL 속도·메모리 | 제로카피 교환(DuckDB·Spark·R) |\n\n- pandas 3.0(2026.1.21): str dtype 기본(PyArrow가 있으면 Arrow 기반, 없으면 object 폴백), Copy-on-Write 기본(연쇄 할당 무효, SettingWithCopyWarning 제거), 파이썬 3.11+. 업그레이드 전 2.3에서 경고를 먼저 정리하라는 것이 공식 권고.\n- 공통 원리는 버퍼 공유다. 아래처럼 표준 라이브러리 array와 NumPy가 복사 없이 같은 메모리를 본다. Arrow는 이 아이디어를 언어 간 표준으로 확장한 것.\n\n~~~python\nimport array, hashlib\nimport numpy as np\n\nbuf = array.array('d', [1.0, 2.0, 3.0])\nview = np.frombuffer(buf, dtype=np.float64)   # 버퍼 프로토콜(PEP 3118): 복사 없음\nbuf[0] = 99.0\nprint(view)                                   # → [99.  2.  3.]\nmv = memoryview(buf)\nprint(mv.format, mv.itemsize, mv.nbytes)      # → d 8 24\n\n# 재현성: 시드 고정 난수 + 데이터 지문\nr1, r2 = np.random.default_rng(2026), np.random.default_rng(2026)\nassert (r1.normal(size=5) == r2.normal(size=5)).all()\ndata = np.random.default_rng(7).integers(0, 100, size=1000)\nprint('데이터 지문:', hashlib.sha256(data.tobytes()).hexdigest()[:12])   # 예: 데이터 지문: 27532130bab6 (NumPy 버전 따라 다를 수 있음)\n~~~\n\n## 4. ML 스택 구조\n- PyTorch: 파이썬 API → ATen(C++ 텐서)·디스패처 → CUDA·cuDNN·CPU 커널. autograd가 연산 기록으로 역전파. torch.compile(2.0)은 TorchDynamo가 PEP 523 프레임 평가 API로 바이트코드를 가로채 그래프를 뽑고 Inductor가 Triton 커널을 생성한다.\n- 서빙: 모델 파일은 pickle 기반 포맷 대신 safetensors 같은 비실행 포맷 선호(보안), ONNX·TensorRT로 런타임 분리.\n- Jupyter: 커널(IPython)과 프런트엔드를 ZeroMQ 메시지 프로토콜로 분리. 탐색에는 강하지만 숨은 상태(셀 실행 순서) 때문에 재현성이 약해 파이프라인 코드는 모듈로 옮긴다.\n\n## 5. free-threading이 AI 워크로드에 주는 의미\n- multiprocessing 기반 데이터 로더는 프로세스 복제·피클 직렬화·공유 메모리 관리 비용이 크다. free-threaded 빌드에서는 순수 파이썬 전처리도 스레드로 병렬화된다.\n- 제약: C 확장이 Py_mod_gil 슬롯으로 GIL 미사용을 선언하지 않으면 임포트 시 GIL이 다시 켜진다. 단일 스레드 성능 약 5~10% 저하(3.14).\n\n~~~python\n# Python 3.14t\nimport sys, sysconfig, threading, time\n\nprint('free-threaded 빌드:', bool(sysconfig.get_config_var('Py_GIL_DISABLED')))   # → True\nprint('GIL 활성:', sys._is_gil_enabled())                                         # → False\n\ndef preprocess(n):                       # 순수 파이썬 CPU 작업(토큰화·전처리 흉내)\n    s = 0\n    for i in range(n):\n        s += i * i % 7\n    return s\n\nN = 1_000_000\nt = time.perf_counter(); [preprocess(N) for _ in range(4)]; seq = time.perf_counter() - t\nt = time.perf_counter()\nths = [threading.Thread(target=preprocess, args=(N,)) for _ in range(4)]\nfor th in ths: th.start()\nfor th in ths: th.join()\npar = time.perf_counter() - t\nprint(f'순차 {seq:.2f}s, 4스레드 {par:.2f}s, {seq / par:.1f}배')   # 예: 순차 0.15s, 4스레드 0.04s, 3.8배\n~~~\n- 이 4코어 컨테이너 실측: free-threaded 3.14t는 2.5~3.8배, 같은 코드를 GIL 빌드(3.13·3.14)에서 돌리면 0.8~1.0배에 그쳤다.\n\n## 6. 재현성·MLOps 관점의 패키징\n- 의존성: uv.lock 또는 PEP 751 pylock.toml(2025.3 승인)로 전이 의존성 해시 고정. CUDA 빌드는 PyTorch 전용 인덱스·local 버전(+cu124 등)으로 구분돼 잠금 파일에 인덱스까지 고정해야 한다.\n- 런타임: 파이썬·CUDA 툴킷·드라이버 호환 행렬을 이미지 다이제스트로 고정, 모델·데이터는 해시로 버전 관리, 실험 추적으로 코드·데이터·파라미터·결과를 한 단위로 기록.\n\n## 7. 버전별 변화·최신 동향\n- NumPy 2.0(2024): ABI·타입 승격 규칙(NEP 50) 변경, 2.x에서 free-threading 지원 확대. pandas 3.0(2026.1): Arrow 문자열·CoW 기본. 파이썬 3.14: free-threaded 공식 지원, 3.15: free-threaded 안정 ABI(abi3t)로 확장 배포 부담 감소 전망, PEP 799 샘플링 프로파일러로 운영 중 분석 쉬워짐.\n\n> 기술사 포인트: \"파이썬 = 제어 평면, 네이티브 커널 = 데이터 평면\"이라는 비유로 시작해 버퍼 프로토콜·Arrow(메모리 표준)·free-threading(병렬성)·잠금 파일(재현성) 네 축으로 전개하면 생태계 질문을 구조적으로 답할 수 있다.",
 "sum": "파이썬은 연산을 C/C++/CUDA 커널에 위임하고 버퍼 프로토콜·NumPy ndarray·Arrow 같은 공통 메모리 표현으로 라이브러리를 엮는 글루 언어라서 데이터·AI 표준이 되었다. pandas(3.0: Arrow 문자열·CoW)와 Polars(Rust·lazy·멀티스레드), PyTorch(파이썬 API → ATen → CUDA, torch.compile) 위에서, free-threading은 전처리 병렬화를, 잠금 파일·이미지 고정·데이터 지문은 재현성을 담당한다.",
 "essay": {
  "q": "데이터·AI 분야의 파이썬 생태계에 대하여 가. 파이썬이 표준 언어가 된 기술적 배경(네이티브 래핑, 버퍼 프로토콜, NumPy) 나. pandas·Polars·Arrow 및 ML 프레임워크 스택의 구조 비교 다. free-threading과 재현성 관점에서 MLOps 패키징·배포 전략을 설명하시오.",
  "intro": "파이썬은 제어 평면, 네이티브 커널은 데이터 평면이라는 분업 구조가 생태계 성공의 핵심이라는 관점 제시",
  "body": [
   "C/CUDA 래핑과 오버헤드 상각, PEP 3118 버퍼 프로토콜, ndarray(버퍼·dtype·shape·strides)와 벡터화·브로드캐스팅",
   "pandas 3.0(str dtype·CoW) vs Polars(Rust·Arrow·lazy 최적화) 비교표, Arrow 제로카피 교환",
   "PyTorch 계층(ATen·디스패처·CUDA), autograd, torch.compile(Dynamo·PEP 523·Inductor)",
   "free-threading(PEP 779, Py_mod_gil, 5~10% 저하)의 데이터 로더 의미, 잠금 파일(PEP 751)·이미지·데이터 해시·시드로 재현성 확보"
  ],
  "concl": "AI 시대 파이썬의 경쟁력은 언어 속도가 아니라 네이티브 커널과의 인터페이스 표준화에 있으며, MLOps는 이를 재현 가능하게 고정하는 일이라는 견해",
  "kw": [
   "버퍼 프로토콜",
   "ndarray",
   "strides",
   "벡터화",
   "Arrow",
   "Polars",
   "torch.compile",
   "free-threading",
   "재현성"
  ]
 },
 "rel": [
  "rt-numpy",
  "rt-gil",
  "rt-native"
 ]
}
);
