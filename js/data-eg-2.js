/* 파이썬 코딩 코넬 노트 데이터 (eg2) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "eg-testing",
 "s": "eg",
 "area": "테스트·품질",
 "title": "pytest로 하는 테스트",
 "kw": [
  "pytest",
  "assert 재작성",
  "fixture scope·yield",
  "conftest.py",
  "parametrize",
  "unittest.mock autospec",
  "분기 커버리지",
  "테스트 피라미드"
 ],
 "cues": [
  [
   "pytest는 평범한 assert 문만으로 어떻게 \"assert 3 == 4, where 3 = add(1, 2)\" 같은 상세한 실패 메시지를 만드는가?",
   "① 임포트 훅(meta path의 AssertionRewritingHook)이 테스트 모듈·conftest.py·pytest 플러그인을 임포트할 때 AST를 재작성해, assert 식의 중간값을 기록하고 실패 시 설명을 만드는 코드로 바꾼다. ② 재작성된 바이트코드는 pytest 태그가 붙은 별도 .pyc로 캐시된다. ③ 일반 모듈은 대상이 아니므로 assert 헬퍼 모듈은 pytest.register_assert_rewrite로 등록해야 하고, python -O는 assert를 제거하므로 운영 코드 검증에 assert를 쓰면 안 된다."
  ],
  [
   "fixture의 scope와 yield 기반 teardown은 어떤 순서로 동작하며, conftest.py의 역할은?",
   "① scope는 function(기본)·class·module·package·session이며 넓은 scope일수록 한 번 만들어 공유한다. ② yield 앞이 setup, 뒤가 teardown이고 정리는 생성의 역순(LIFO)으로, 예외가 나도 실행된다. ③ 넓은 scope fixture가 좁은 scope fixture에 의존하면 ScopeMismatch 오류. ④ conftest.py는 디렉터리 단위로 fixture·훅을 공유하며 import 없이 인자 이름으로 주입되는 의존성 주입 컨테이너 역할을 한다."
  ],
  [
   "mock.patch의 대상 문자열은 \"정의된 곳\"과 \"쓰이는 곳\" 중 어디를 가리켜야 하는가? 그 이유는?",
   "쓰이는(조회되는) 곳을 패치한다. from time import time 은 time 함수 객체를 svc 모듈 네임스페이스에 새 이름으로 바인딩하므로, time.time을 바꿔도 svc.time은 옛 객체를 가리킨다. 따라서 patch(\"svc.time\")이 맞고, import time 후 time.time()으로 부르는 코드라면 patch(\"time.time\")이 통한다. 이름은 네임스페이스 딕셔너리의 키라는 바인딩 원리의 결과다."
  ],
  [
   "MagicMock과 spec·autospec의 차이와, autospec을 써야 하는 이유는?",
   "① MagicMock은 접근하는 모든 속성을 자동 생성하므로 메서드 이름 오타나 인자 개수 오류도 통과하는 \"거짓 통과\"가 생긴다. ② spec은 실제 객체에 있는 속성 이름만 허용하고, autospec(create_autospec, patch(..., autospec=True))은 메서드 시그니처까지 검사해 잘못된 호출에 TypeError를 낸다. ③ mock.seal(3.7)은 이후 속성 자동 생성을 막는다. ④ 그래도 목 남용은 구현 세부와 결합된 깨지기 쉬운 테스트를 만든다."
  ],
  [
   "구문(line) 커버리지와 분기(branch) 커버리지는 어떻게 다르고, coverage.py는 이를 어떻게 측정하는가?",
   "① 구문 커버리지는 실행된 줄의 비율, 분기 커버리지는 줄과 줄 사이 전이(arc) 중 실행된 비율이다. ② else 없는 if에서 조건이 항상 참이면 줄은 100%여도 거짓 경로 arc가 빠진다(coverage run --branch). ③ 측정은 sys.settrace 기반 C 트레이서(ctrace) 또는 3.12+ sys.monitoring(PEP 669) 기반 sysmon 코어로 하며, coverage 7.9.1부터 3.14+에서 sysmon이 기본(분기 측정은 3.14+에서만 sysmon 가능). ④ 커버리지는 \"실행됐다\"일 뿐 \"검증됐다\"가 아니다."
  ],
  [
   "unittest와 pytest를 비교하고, 테스트 피라미드가 권하는 구성은?",
   "① unittest는 JUnit 계열 xUnit 구조(TestCase 클래스, setUp/tearDown, self.assertEqual)로 표준 라이브러리에 포함된다. ② pytest는 함수+assert, fixture 의존성 주입, parametrize, 마커, pluggy 기반 플러그인 생태계를 제공하고 unittest 테스트도 그대로 실행한다. ③ 피라미드(Mike Cohn)는 빠르고 안정적인 단위 테스트를 가장 많이, 통합 테스트를 중간, 느리고 불안정한 E2E를 가장 적게 두어 피드백 속도와 신뢰도를 함께 얻으라는 권고다."
  ]
 ],
 "notes": "## 1. 개념: 테스트 프레임워크가 하는 일\n- 테스트 프레임워크 = ① 테스트 수집(collection) ② 준비·정리(fixture) ③ 실행과 격리 ④ 판정(assert) ⑤ 보고. pytest는 이 각 단계를 훅(pluggy)으로 열어 두어 플러그인이 끼어들 수 있다.\n\n| 항목 | unittest (표준) | pytest |\n|---|---|---|\n| 테스트 단위 | TestCase 하위 클래스의 test_ 메서드 | test_ 함수(클래스도 가능) |\n| 판정 | self.assertEqual 등 수십 개 메서드 | 평범한 assert + 재작성 |\n| 준비·정리 | setUp/tearDown, setUpClass | fixture(scope, yield, 의존성 주입) |\n| 매개변수화 | subTest | @pytest.mark.parametrize |\n| 확장 | 상속 | 플러그인(훅) 생태계, conftest.py |\n\n## 2. 동작 원리: assert 재작성과 fixture 그래프\n- **assert 재작성**: pytest는 meta path 임포트 훅으로 테스트 모듈·conftest·플러그인의 AST를 고쳐, assert 식의 하위 식 값을 임시 변수에 담고 실패 시 설명 문자열을 조립하는 코드로 바꾼다. 그래서 \"where 3 = add(1, 2)\"처럼 중간값이 보인다. 헬퍼 모듈은 pytest.register_assert_rewrite로 등록해야 한다.\n- **fixture = 의존성 주입**: 테스트 함수의 인자 이름을 보고 fixture를 찾아 의존 그래프를 만들고, scope별로 캐시한다. yield 뒤 코드는 생성 역순으로 실행된다.\n- **parametrize**: 하나의 테스트 함수를 인자 조합마다 별개 테스트 항목(ID: test_add[1-2-4])으로 펼친다. 마커는 skip·skipif·xfail(strict=True면 예상 밖 통과도 실패) 같은 메타데이터이며, 사용자 정의 마커는 설정에 등록해야 한다(strict_markers).\n\n~~~python\nimport contextlib, io, pathlib, sys, tempfile, pytest\n\nd = pathlib.Path(tempfile.mkdtemp())\n(d / \"conftest.py\").write_text('''\nimport pytest\nLOG = []\n@pytest.fixture(scope=\"session\")\ndef db():\n    LOG.append(\"db:setup\")\n    yield {\"users\": []}\n    LOG.append(\"db:teardown\")\n@pytest.fixture\ndef user(db):\n    db[\"users\"].append(\"kim\"); LOG.append(\"user:setup\")\n    yield \"kim\"\n    db[\"users\"].remove(\"kim\"); LOG.append(\"user:teardown\")\n''')\n(d / \"test_demo.py\").write_text('''\nimport pytest\ndef add(a, b):\n    return a + b\n@pytest.mark.parametrize(\"a,b,want\", [(1, 1, 2), (2, 3, 5), (1, 2, 4)])\ndef test_add(a, b, want):\n    assert add(a, b) == want\ndef test_user(user, db):\n    assert db[\"users\"] == [\"kim\"]\ndef test_user_again(user, db):\n    assert len(db[\"users\"]) == 1     # 앞 테스트의 흔적이 없다 = 격리\n''')\nbuf = io.StringIO()\nwith contextlib.redirect_stdout(buf):\n    rc = pytest.main([\"-q\", \"-p\", \"no:cacheprovider\", \"--rootdir\", str(d), str(d)])\nprint(int(rc))                        # → 1  (실패 테스트 있음)\nfor line in buf.getvalue().splitlines():\n    if line.startswith(\"E \"):\n        print(line[1:].strip())\n# → assert 3 == 4\n# → +  where 3 = add(1, 2)\nprint(sys.modules[\"conftest\"].LOG)\n# → ['db:setup', 'user:setup', 'user:teardown', 'user:setup', 'user:teardown', 'db:teardown']\n~~~\n\n## 3. 테스트 격리와 unittest.mock\n- 격리 원칙: 테스트는 순서·다른 테스트·외부 상태에 의존하지 않는다. 도구: tmp_path(임시 디렉터리), monkeypatch(환경변수·속성 임시 교체), function scope fixture, 무작위 순서 실행(pytest-randomly), 병렬 실행(pytest-xdist)으로 숨은 의존을 드러낸다.\n- patch는 이름이 **조회되는 곳**을 바꾼다. MagicMock은 무엇이든 받아 주므로 autospec으로 실제 시그니처를 강제한다.\n\n~~~python\nimport sys, types\nfrom unittest import mock\n\nsvc = types.ModuleType(\"svc\")         # 테스트 대상 모듈을 즉석에서 만든다\nexec(\"from time import time\\nimport time as _t\\n\"\n     \"def stamp():\\n    return {'a': time(), 'b': _t.time()}\\n\", svc.__dict__)\nsys.modules[\"svc\"] = svc\n\nwith mock.patch(\"time.time\", return_value=0.0):   # 정의된 곳만 패치\n    r = svc.stamp()\nprint(r[\"a\"] == 0.0, r[\"b\"] == 0.0)                # → False True\nwith mock.patch(\"svc.time\", return_value=0.0):     # 쓰이는 곳을 패치\n    print(svc.stamp()[\"a\"])                        # → 0.0\n\nclass Repo:\n    def save(self, user_id: int, data: dict) -> bool: ...\n\nmock.MagicMock().svae(1, {})                       # 오타도 조용히 통과(거짓 통과)\nstrict = mock.create_autospec(Repo, instance=True)\nfor bad in (lambda: strict.svae(1, {}), lambda: strict.save(1)):\n    try:\n        bad()\n    except (AttributeError, TypeError) as e:\n        print(type(e).__name__, e)\n# → AttributeError Mock object has no attribute 'svae'\n# → TypeError missing a required argument: 'data'\nstrict.save(1, {\"n\": 1})\nstrict.save.assert_called_once_with(1, {\"n\": 1})\n~~~\n\n## 4. 커버리지: 구문 vs 분기\n- coverage.py는 줄 실행 이벤트를 받아 \"직전 줄 → 현재 줄\" arc를 기록하고, 정적 분석으로 구한 가능한 arc 집합과 비교해 놓친 분기를 찾는다. 아래는 3.12+ sys.monitoring(PEP 669)으로 그 원리를 재현한 것이다.\n\n~~~python\nimport sys\nmon, TOOL = sys.monitoring, sys.monitoring.COVERAGE_ID\n\ndef classify(x):\n    label = \"small\"\n    if x > 10:\n        label = \"big\"\n    return label\n\ncode, first = classify.__code__, classify.__code__.co_firstlineno\narcs, state = set(), {\"last\": -1}          # -1 = 함수 진입, 0 = 함수 종료\ndef on_line(c, line):\n    if c is code:\n        arcs.add((state[\"last\"], line - first)); state[\"last\"] = line - first\ndef on_return(c, off, val):\n    if c is code:\n        arcs.add((state[\"last\"], 0)); state[\"last\"] = -1\n\nmon.use_tool_id(TOOL, \"mini-cov\")\nmon.register_callback(TOOL, mon.events.LINE, on_line)\nmon.register_callback(TOOL, mon.events.PY_RETURN, on_return)\nmon.set_local_events(TOOL, code, mon.events.LINE | mon.events.PY_RETURN)\nassert classify(42) == \"big\"               # 테스트는 이것 하나뿐\nmon.set_local_events(TOOL, code, 0); mon.free_tool_id(TOOL)\n\nlines = {b for a, b in arcs if b > 0}\nprint(\"구문:\", f\"{len(lines)}/4\")           # → 구문: 4/4\npossible = {(-1, 1), (1, 2), (2, 3), (2, 4), (3, 4), (4, 0)}\nprint(\"놓친 분기:\", sorted(possible - arcs)) # → 놓친 분기: [(2, 4)]\n~~~\n\n## 5. 설계 판단: 테스트 피라미드\n- 피라미드: 단위(많이, 밀리초) > 통합(중간) > E2E(적게, 느리고 불안정). 변형으로 통합 테스트를 두껍게 두는 \"테스팅 트로피\"도 있다. 핵심 기준은 **피드백 속도 × 실패 원인 특정 용이성 × 운영 유사성**의 균형.\n- 커버리지 목표는 하한선(예: 신규 코드 80% + 분기)으로 쓰고, 100% 자체를 목표로 삼지 않는다. 검증력은 뮤테이션 테스트로 본다(eg-test-adv).\n\n## 6. 버전별 변화·최신 동향\n- pytest 9.0(2025.11.5): pyproject.toml의 [tool.pytest] 테이블에서 네이티브 TOML 타입으로 설정(기존 [tool.pytest.ini_options]는 문자열 방식으로 유지), subtests 내장(실험적), strict 옵션(strict_config·strict_markers·strict_xfail 등 일괄), Python 3.9 지원 중단. 2026.10.27에 9.2.0.\n- coverage.py 7.9.1(2025.6): 3.14+에서 sysmon 코어 기본. unittest.mock: AsyncMock(3.8), ThreadingMock(3.13).\n\n> 기술사 포인트: \"assert 재작성(임포트 훅·AST 변환) → fixture 의존성 주입 그래프 → patch는 조회 위치 → autospec으로 거짓 통과 차단 → 분기 커버리지의 arc 원리\" 순으로 내부 동작을 설명하고, 커버리지 ≠ 검증력이라는 한계와 피라미드 비율로 견해를 맺는다.",
 "sum": "pytest는 임포트 훅으로 assert를 AST 재작성해 중간값을 보여주고, fixture를 인자 이름 기반 의존성 주입 그래프로 관리하며 scope 캐시와 yield 역순 정리를 제공한다. mock.patch는 이름이 조회되는 곳을 바꿔야 하고, autospec으로 시그니처를 강제해 거짓 통과를 막는다. 커버리지는 실행 arc를 세는 것이므로 분기 측정까지 보되 검증력의 대용으로 오해하지 말아야 한다.",
 "essay": {
  "q": "파이썬 테스트 자동화에 대하여 가. unittest와 pytest의 구조 비교 및 pytest assert 재작성의 동작 원리 나. fixture(scope·yield·conftest)와 unittest.mock(patch 대상·autospec)을 이용한 테스트 격리 방안 다. 구문·분기 커버리지의 측정 원리와 테스트 피라미드 관점의 품질 전략을 설명하시오.",
  "intro": "테스트는 회귀를 막는 안전망이며, 빠르고 격리되고 결정적인 테스트가 지속적 배포의 전제다.",
  "body": [
   "unittest(xUnit, TestCase) vs pytest(함수+assert, 플러그인) 비교표, 임포트 훅이 AST를 재작성해 중간값 기록",
   "fixture scope 5단계와 yield LIFO 정리, conftest 의존성 주입, tmp_path·monkeypatch, patch는 조회 위치, create_autospec으로 시그니처 검사",
   "커버리지 측정: settrace/sys.monitoring(PEP 669) 줄 이벤트 → arc 기록 → 가능한 arc와 비교, else 없는 if 사례",
   "테스트 피라미드(단위>통합>E2E), 커버리지 하한선 + 뮤테이션 테스트로 검증력 보완, CI 게이트"
  ],
  "concl": "커버리지 숫자보다 \"실패해야 할 때 실패하는가\"를 기준으로, 빠른 단위 테스트 중심 피라미드와 autospec·격리 원칙을 표준화해야 한다.",
  "kw": [
   "assert 재작성",
   "임포트 훅",
   "fixture scope",
   "yield teardown",
   "conftest",
   "autospec",
   "patch 조회 위치",
   "분기 커버리지",
   "테스트 피라미드"
  ]
 },
 "rel": [
  "eg-test-adv",
  "eg-quality",
  "lc-scope"
 ]
},
{
 "id": "eg-test-adv",
 "s": "eg",
 "area": "테스트·품질",
 "title": "고급 테스트 기법",
 "kw": [
  "Hypothesis",
  "축소(shrinking)",
  "테스트 더블",
  "뮤테이션 테스트",
  "doctest",
  "스냅샷 테스트",
  "비동기 테스트",
  "플레이키 테스트"
 ],
 "cues": [
  [
   "속성 기반 테스트(Hypothesis)는 예시 기반 테스트와 무엇이 다르며, \"축소(shrinking)\"는 왜 중요한가?",
   "① 예시 기반은 사람이 고른 입력 몇 개를 검사하고, 속성 기반은 \"모든 입력에 대해 성립해야 할 성질\"(왕복 decode(encode(x))==x, 불변식, 기준 구현과 비교)을 선언하면 전략(strategy)이 입력을 대량 생성한다. ② 실패를 찾으면 입력을 점점 단순화해 최소 반례(예: [0, 1])로 줄여 디버깅을 쉽게 한다. ③ 찾은 반례는 예제 데이터베이스(.hypothesis/)에 저장돼 다음 실행에서 먼저 재시도된다."
  ],
  [
   "테스트 더블 다섯 가지(더미·스텁·스파이·목·페이크)를 구분하라.",
   "(Gerard Meszaros 분류) ① 더미: 자리만 채우고 쓰이지 않는 객체. ② 스텁: 미리 정한 값을 반환(상태 검증용 입력 제공). ③ 스파이: 스텁 + 호출 기록을 남겨 나중에 검사. ④ 목: 기대 호출을 미리 정하고 그 상호작용 자체를 검증(행위 검증). ⑤ 페이크: 실제로 동작하는 단순 구현(인메모리 DB, 가짜 시계). unittest.mock의 Mock은 상황에 따라 스텁·스파이·목 역할을 모두 한다."
  ],
  [
   "뮤테이션 테스트의 원리와 뮤테이션 점수, 비용을 줄이는 방법은?",
   "① 코드에 작은 결함(>=→>, and→or, 상수 변경 등 변이 연산자)을 주입한 뮤턴트를 만들고 테스트를 돌려, 실패하면 killed·통과하면 survived로 판정한다. ② 뮤테이션 점수 = killed / (전체 − 동등 뮤턴트). 살아남은 뮤턴트는 경곗값 테스트 누락 같은 검증 공백을 가리킨다. ③ 뮤턴트 수×테스트 시간이라 비싸므로 변경된 코드만, 해당 코드를 덮는 테스트만 실행하고 야간 배치로 돌린다. mutmut 3은 fork 기반 프로세스 격리를 써서 Windows는 WSL이 필요하다."
  ],
  [
   "스냅샷 테스트와 doctest는 각각 언제 유용하고 어떤 함정이 있는가?",
   "① 스냅샷: 출력(JSON, HTML, CLI 출력)을 파일로 저장해 두고 이후 실행 결과와 비교. 큰 출력의 회귀 탐지에 싸지만, 갱신을 습관적으로 승인하면 검증이 무력화되고 시간·ID 같은 비결정 값은 정규화해야 한다(syrupy, inline-snapshot). ② doctest: 독스트링의 >>> 예제를 실행해 문서와 코드가 어긋나지 않게 한다. repr·딕셔너리 순서·부동소수점 표기에 민감해 복잡한 검증에는 부적합하다."
  ],
  [
   "비동기 코드를 테스트하는 방법과 최근 변화는?",
   "① 표준: unittest.IsolatedAsyncioTestCase(3.8+)가 테스트마다 새 이벤트 루프를 만들고 async def 테스트·asyncSetUp을 지원한다. ② pytest: pytest-asyncio(기본 strict 모드, @pytest.mark.asyncio) 또는 anyio 플러그인. pytest-asyncio 1.0(2025.5.26)에서 폐기 예정이던 event_loop fixture가 제거되고 loop_scope로 루프 범위를 지정한다. ③ 실제 sleep 대신 시계·sleep을 주입해 페이크로 바꾸고, asyncio.timeout(3.11+)으로 행(hang)을 막는다."
  ],
  [
   "플레이키(flaky) 테스트의 주요 원인과 올바른 대응, 그리고 테스트 가능한 설계란?",
   "① 원인: 테스트 순서 의존·공유 상태, 실제 시간·타임존, 무작위 시드, 네트워크·외부 서비스, 동시성 경쟁, 자원 누수, 부동소수점. ② 대응: 재현(시드 고정, 무작위 순서·반복 실행으로 탐지) → 원인 제거(의존성 주입, 페이크, 격리) → 임시 격리(quarantine)·재시도는 증상 완화일 뿐 기한을 정한다. ③ 테스트 가능한 설계: 순수 로직과 부수효과 분리(functional core, imperative shell), 시계·난수·I/O를 인자로 주입, Humble Object 패턴."
  ]
 ],
 "notes": "## 1. 개념: \"무엇을 더 검증할 것인가\"\n- 기본 단위 테스트는 사람이 떠올린 사례만 검사한다. 고급 기법은 그 사각지대를 다른 축에서 메운다.\n\n| 기법 | 묻는 질문 | 도구 | 비용·함정 |\n|---|---|---|---|\n| 속성 기반 | 모든 입력에서 성질이 성립하나? | Hypothesis | 좋은 속성 찾기가 어려움 |\n| 뮤테이션 | 테스트가 결함을 잡아내나? | mutmut, cosmic-ray | 실행 시간 큼, 동등 뮤턴트 |\n| 스냅샷 | 출력이 예전과 같은가? | syrupy, inline-snapshot | 무심코 갱신 승인 |\n| doctest | 문서 예제가 맞나? | doctest(표준) | repr 의존, 복잡 검증 부적합 |\n| 테스트 더블 | 외부 의존 없이 단위를 검증하나? | unittest.mock, 페이크 | 과도한 목 = 구현 결합 |\n\n## 2. 속성 기반 테스트와 축소\n- Hypothesis는 전략(st.text(), st.lists(...))으로 입력을 생성하고, 실패하면 내부 선택 시퀀스를 줄여 가며 최소 반례를 찾는다(축소). 대표 속성: 왕복(round-trip), 불변식(정렬 결과는 비내림차순), 기준 구현 비교(oracle), 멱등성. 상태 기계 테스트(RuleBasedStateMachine)로 API 호출 순서도 탐색한다.\n\n~~~python\nfrom hypothesis import given, settings, strategies as st\n\ndef rle_encode(s):\n    out = []\n    for ch in s:\n        if out and out[-1][0] == ch:\n            out[-1][1] += 1\n        else:\n            out.append([ch, 1])\n    return [(c, n) for c, n in out]\n\ndef rle_decode(pairs):\n    return \"\".join(c * n for c, n in pairs)\n\n@settings(database=None, derandomize=True)   # 재현성을 위해 고정(데모용)\n@given(st.text())\ndef test_roundtrip(s):                        # 속성: 왕복하면 원래 값\n    assert rle_decode(rle_encode(s)) == s\ntest_roundtrip()\nprint(\"round-trip OK\")                         # → round-trip OK\n\ndef buggy_mean(xs):                            # 버그: 정수 나눗셈\n    return sum(xs) // len(xs)\n\n@settings(database=None, derandomize=True)\n@given(st.lists(st.integers(min_value=0, max_value=100), min_size=1))\ndef test_mean(xs):                             # 기준 구현(oracle)과 비교\n    assert buggy_mean(xs) == sum(xs) / len(xs)\ntry:\n    test_mean()\nexcept AssertionError as e:\n    print(\" \".join(e.__notes__[-1].split()))   # → Failing test case: test_mean( xs=[0, 1], )\n~~~\n\n## 3. 뮤테이션 테스트: 테스트를 시험한다\n- 커버리지 100%여도 경곗값을 안 보면 결함을 못 잡는다. 아래는 AST로 비교·논리 연산자를 뒤집는 미니 뮤테이터다(mutmut이 하는 일의 축소판). mutmut 3은 뮤턴트마다 소스를 다시 쓰는 대신 트램펄린 함수로 런타임에 원본/뮤턴트를 고르고, fork로 프로세스를 격리한다.\n\n~~~python\nimport ast, textwrap\n\nSRC = textwrap.dedent('''\ndef is_adult(age):\n    return age >= 19\ndef discount(price, vip):\n    if vip and price > 100:\n        return price * 0.9\n    return price\n''')\n\ndef weak(ns):                       # 줄 커버리지 100%인 테스트\n    adult, disc = ns[\"is_adult\"], ns[\"discount\"]\n    assert adult(30) and not adult(10)\n    assert disc(200, True) == 180 and disc(200, False) == 200\n\ndef strong(ns):                     # 경곗값 테스트 추가\n    weak(ns)\n    adult, disc = ns[\"is_adult\"], ns[\"discount\"]\n    assert adult(19) and disc(100, True) == 100\n\nSWAP = {ast.GtE: ast.Gt, ast.Gt: ast.GtE, ast.And: ast.Or}\n\nclass Mutator(ast.NodeTransformer):\n    def __init__(self, target):\n        self.target, self.i, self.desc = target, 0, None\n    def flip(self, node, op):\n        if type(op) in SWAP:\n            if self.i == self.target:\n                self.desc = f\"L{node.lineno} {type(op).__name__}->{SWAP[type(op)].__name__}\"\n                op = SWAP[type(op)]()\n            self.i += 1\n        return op\n    def visit_Compare(self, node):\n        node.ops = [self.flip(node, op) for op in node.ops]\n        return node\n    def visit_BoolOp(self, node):\n        self.generic_visit(node)\n        node.op = self.flip(node, node.op)\n        return node\n\ndef mutants():\n    k = 0\n    while True:\n        m = Mutator(k)\n        tree = ast.fix_missing_locations(m.visit(ast.parse(SRC)))\n        if m.desc is None:\n            return\n        ns = {}\n        exec(compile(tree, \"<mutant>\", \"exec\"), ns)\n        yield m.desc, ns\n        k += 1\n\nfor suite in (weak, strong):\n    res = []\n    for desc, ns in mutants():\n        try:\n            suite(ns); res.append(f\"{desc}:SURVIVED\")\n        except AssertionError:\n            res.append(f\"{desc}:killed\")\n    print(suite.__name__, res)\n# → weak ['L3 GtE->Gt:SURVIVED', 'L5 Gt->GtE:SURVIVED', 'L5 And->Or:killed']\n# → strong ['L3 GtE->Gt:killed', 'L5 Gt->GtE:killed', 'L5 And->Or:killed']\n~~~\n\n## 4. 테스트 더블·비동기·doctest와 테스트 가능한 설계\n- 시계·sleep을 주입하면 페이크로 바꿔 백오프 로직을 즉시, 결정적으로 검증할 수 있다. 이것이 플레이키 테스트를 원천 차단하는 설계 방법이다.\n\n~~~python\nimport asyncio, doctest, io, unittest\n\ndef slugify(title):\n    '''\n    >>> slugify(\"Hello World\")\n    'hello-world'\n    '''\n    return \"-\".join(title.lower().split())\nprint(doctest.testmod())                    # → TestResults(failed=0, attempted=1)\n\nclass FakeClock:                            # 페이크: 실제로 기다리지 않고 기록만\n    def __init__(self): self.slept = []\n    async def sleep(self, s): self.slept.append(s)\n\nasync def retry(op, clock, tries=3, base=0.5):\n    for i in range(tries):\n        try:\n            return await op()\n        except ConnectionError:\n            if i == tries - 1:\n                raise\n            await clock.sleep(base * 2 ** i)  # 지수 백오프\n\nclass RetryTest(unittest.IsolatedAsyncioTestCase):\n    async def test_backoff(self):\n        seq = iter([ConnectionError, ConnectionError, \"ok\"])\n        async def op():\n            v = next(seq)\n            if v is ConnectionError:\n                raise v()\n            return v\n        clock = FakeClock()\n        self.assertEqual(await retry(op, clock), \"ok\")\n        self.assertEqual(clock.slept, [0.5, 1.0])\n    async def test_no_hang(self):\n        with self.assertRaises(TimeoutError):\n            async with asyncio.timeout(0.01):   # 3.11+\n                await asyncio.Event().wait()\n\nres = unittest.TextTestRunner(stream=io.StringIO()).run(\n    unittest.defaultTestLoader.loadTestsFromTestCase(RetryTest))\nprint(res.testsRun, res.wasSuccessful())    # → 2 True\n~~~\n\n## 5. 플레이키 테스트 대응 절차\n- 탐지: 무작위 순서(pytest-randomly), 반복 실행, CI 실패 이력 집계. 재현: 시드·시간 고정. 원인 제거: 공유 상태 제거, 페이크 주입, 대기는 sleep 대신 조건 대기. 재시도(pytest-rerunfailures)·격리는 기한 있는 임시 조치다.\n\n## 6. 버전별 변화·최신 동향\n- pytest-asyncio 1.0(2025.5.26): event_loop fixture 제거, loop_scope로 루프 범위 지정. pytest 9.0(2025.11): subtests 내장(실험적).\n- mutmut 3: fork 기반 격리(Windows는 WSL), mypy·pyrefly로 타입상 불가능한 뮤턴트 걸러내기 옵션.\n\n> 기술사 포인트: 고급 기법을 \"검증 공백의 축\"(입력 공간=속성 기반, 테스트 검증력=뮤테이션, 출력 회귀=스냅샷, 외부 의존=테스트 더블)으로 분류해 표로 제시하고, 플레이키 대응은 재시도가 아니라 주입 가능한 설계로 원인을 없애는 것이라고 견해를 낸다.",
 "sum": "속성 기반 테스트는 성질을 선언해 입력을 대량 생성하고 최소 반례로 축소하며, 뮤테이션 테스트는 결함을 주입해 테스트의 검증력을 측정한다. 테스트 더블은 더미·스텁·스파이·목·페이크로 구분되며 과도한 목은 구현 결합을 낳는다. 플레이키 테스트는 시계·난수·I/O를 주입하는 테스트 가능한 설계로 원인을 제거해야 한다.",
 "essay": {
  "q": "고급 소프트웨어 테스트 기법에 대하여 가. 속성 기반 테스트의 개념과 축소(shrinking) 원리 나. 뮤테이션 테스트의 절차, 뮤테이션 점수, 커버리지와의 관계 다. 테스트 더블 분류와 플레이키 테스트의 원인·대응 및 테스트 가능한 설계 원칙을 설명하시오.",
  "intro": "줄 커버리지만으로는 테스트가 결함을 잡는 능력을 보장할 수 없어, 입력 공간과 검증력을 다른 축에서 점검하는 기법이 필요하다.",
  "body": [
   "속성 기반: 왕복·불변식·오라클 속성, Hypothesis 전략 생성, 최소 반례 축소, 예제 DB 재실행",
   "뮤테이션: 변이 연산자 → 뮤턴트 → killed/survived, 점수 = killed/(전체-동등), 경곗값 누락 탐지, 증분 실행으로 비용 절감",
   "테스트 더블 5종(Meszaros), 상태 검증 vs 행위 검증, 목 남용의 구현 결합",
   "플레이키 원인(순서·시간·난수·네트워크·동시성)과 탐지·재현·제거·격리, 의존성 주입·functional core/imperative shell"
  ],
  "concl": "고급 기법은 비용이 크므로 핵심 도메인 로직에 선별 적용하고, 근본적으로는 부수효과를 경계로 밀어내는 설계가 테스트 품질을 결정한다.",
  "kw": [
   "속성 기반 테스트",
   "Hypothesis",
   "축소",
   "뮤테이션 점수",
   "동등 뮤턴트",
   "테스트 더블",
   "스텁",
   "목",
   "플레이키"
  ]
 },
 "rel": [
  "eg-testing",
  "rt-asyncio",
  "eg-patterns"
 ]
},
{
 "id": "eg-quality",
 "s": "eg",
 "area": "테스트·품질",
 "title": "정적 분석·린트·포맷팅",
 "kw": [
  "Ruff",
  "flake8·pylint",
  "Black·ruff format",
  "타입 검사기",
  "pre-commit",
  "순환 복잡도",
  "Bandit",
  "품질 게이트"
 ],
 "cues": [
  [
   "린터와 포맷터의 역할 차이와, 둘을 분리하는 이유는?",
   "① 포맷터(Black, ruff format)는 의미를 바꾸지 않고 배치만 결정론적으로 정해 스타일 논쟁을 없앤다(같은 입력 → 같은 출력, 멱등). ② 린터(Ruff, flake8, pylint)는 버그 가능성·안티패턴·스타일 위반을 진단하며 일부만 자동 수정한다. ③ 분리하면 포맷은 무조건 자동 적용, 린트는 규칙 선택·예외(noqa)를 팀이 판단하는 식으로 책임이 나뉜다. 포맷 관련 린트 규칙(E501 등)은 포맷터와 충돌하므로 끈다."
  ],
  [
   "Ruff가 기존 도구보다 빠른 이유와 무엇을 대체하는가?",
   "① Rust로 작성돼 한 번 파싱한 AST·토큰을 모든 규칙이 공유하고, 파일 단위 병렬 처리와 캐시를 쓴다(공식 문서: flake8·Black 대비 10~100배). ② 900개 이상 내장 규칙으로 flake8과 그 플러그인(bugbear 등), isort, pyupgrade, pydocstyle, autoflake, flake8-bandit(S 규칙)을 대체하고 ruff format으로 Black을 대체한다. ③ 한계: pylint처럼 타입 추론 기반의 깊은 모듈 간 분석은 하지 않는다."
  ],
  [
   "Black은 포맷 결과의 안전성을 어떻게 보장하며, 포맷터가 AST가 아닌 구체 구문 트리(CST)를 다루는 이유는?",
   "① Black은 포맷 전후 소스를 각각 AST로 파싱해 동등한지 비교하고, 다르면 출력하지 않는다(--fast로 생략 가능). 두 번 포맷해도 같은지(안정성)도 검사한다. ② AST에는 주석·괄호·빈 줄 같은 정보가 없어 ast.unparse로 재생성하면 주석이 사라진다. 그래서 Black은 blib2to3 CST를, Ruff는 주석을 노드에 붙인 자체 트리를 쓴다."
  ],
  [
   "순환 복잡도(McCabe)의 계산법과 한계, 도구별로 값이 다른 이유는?",
   "① 제어 흐름 그래프에서 V(G) = E − N + 2P, 실무적으로 1 + 결정 지점 수(if·for·while·except·조건식 등). McCabe(1976)는 함수당 10 이하를 권했다. ② 독립 경로 수이므로 필요한 최소 테스트 수의 지표다. ③ and/or 단락 평가, try/except, 컴프리헨션을 셀지가 도구마다 달라 같은 함수도 flake8(mccabe)과 Ruff C901 값이 다를 수 있다. ④ 중첩 깊이를 반영 못 해 가독성 지표로는 인지 복잡도(Cognitive Complexity)가 보완한다."
  ],
  [
   "pre-commit 훅과 CI 품질 게이트는 어떻게 역할을 나누는가?",
   "① pre-commit(또는 호환 구현 prek)은 커밋 전에 변경 파일에만 빠른 검사(포맷, 린트, 비밀 탐지, 큰 파일)를 돌려 피드백을 앞당긴다. 하지만 --no-verify로 우회 가능하다. ② CI 게이트는 우회 불가한 최종 관문으로, 같은 도구·같은 버전(잠금)으로 전체 검사 + 타입 검사 + 테스트·커버리지 하한 + 보안 스캔을 돌려 실패 시 머지를 막는다. ③ 두 곳의 도구 버전을 하나의 설정으로 고정해 \"내 PC에선 통과\" 불일치를 막는다."
  ],
  [
   "Bandit 같은 보안 정적 분석의 원리와 한계는?",
   "① AST를 순회하며 위험 패턴(eval·exec, pickle.loads, subprocess shell=True, yaml.load, 하드코딩된 비밀번호, assert 의존 검증, 약한 해시)을 플러그인 규칙으로 탐지하고 심각도·신뢰도를 매긴다. Ruff의 S 규칙이 같은 검사를 재구현한다. ② 패턴 매칭이라 데이터 흐름(taint)을 추적하지 않아 오탐·미탐이 있다. 상수 문자열 shell=True도 경고하고, 여러 단계를 거친 입력은 놓칠 수 있다. ③ 의존성 취약점(pip-audit)·비밀 스캔·SAST 도구와 함께 계층적으로 쓴다."
  ]
 ],
 "notes": "## 1. 개념: 실행 없이 코드 품질을 보는 계층\n| 계층 | 질문 | 대표 도구 | 자동 수정 |\n|---|---|---|---|\n| 포맷 | 배치가 일관적인가? | Black, ruff format | 전부(결정론적) |\n| 린트 | 버그 냄새·안티패턴이 있나? | Ruff, flake8, pylint | 일부 |\n| 타입 | 타입이 모순되지 않나? | mypy, pyright, ty, pyrefly | 없음 |\n| 복잡도 | 이해·테스트하기 어려운가? | mccabe(C901), radon | 없음 |\n| 보안 | 위험 API·패턴이 있나? | Bandit, Ruff S 규칙 | 거의 없음 |\n\n- flake8 = pyflakes(논리 오류) + pycodestyle(PEP 8) + mccabe(복잡도)의 묶음이다. pylint는 astroid로 타입을 추론해 더 깊이 보지만 느리고 오탐 조정이 필요하다. Ruff는 이 둘의 규칙 상당수를 한 번의 파싱으로 처리한다.\n\n## 2. 동작 원리: 린터는 AST 방문자\n- 대부분의 린트 규칙은 \"AST를 순회하며 특정 노드 모양을 찾는 방문자\"다. 아래는 Ruff 규칙 번호를 흉내 낸 미니 린터다. 같은 코드를 이 컨테이너의 ruff 0.16.9로 검사하면 B006·E722·E711·S307·S602 다섯 건이 똑같이 나온다.\n\n~~~python\nimport ast, textwrap\n\nSRC = textwrap.dedent('''\nimport subprocess\ndef load(path, cache={}):\n    try:\n        return cache[path]\n    except:\n        pass\n    if path == None:\n        return eval(open(path).read())\n    subprocess.run(\"cat \" + path, shell=True)\n''')\n\nclass MiniLinter(ast.NodeVisitor):\n    def __init__(self):\n        self.found = []\n    def report(self, node, code, msg):\n        self.found.append((node.lineno, code, msg))\n    def visit_FunctionDef(self, node):\n        for d in node.args.defaults + node.args.kw_defaults:\n            if isinstance(d, (ast.List, ast.Dict, ast.Set)):\n                self.report(d, \"B006\", \"가변 기본 인자\")\n        self.generic_visit(node)\n    def visit_ExceptHandler(self, node):\n        if node.type is None:\n            self.report(node, \"E722\", \"bare except\")\n        self.generic_visit(node)\n    def visit_Compare(self, node):\n        for op, right in zip(node.ops, node.comparators):\n            if isinstance(op, (ast.Eq, ast.NotEq)) and isinstance(right, ast.Constant) and right.value is None:\n                self.report(node, \"E711\", \"None 비교는 is 사용\")\n        self.generic_visit(node)\n    def visit_Call(self, node):\n        if isinstance(node.func, ast.Name) and node.func.id == \"eval\":\n            self.report(node, \"S307\", \"eval 사용(보안)\")\n        for kw in node.keywords:\n            if kw.arg == \"shell\" and isinstance(kw.value, ast.Constant) and kw.value.value is True:\n                self.report(node, \"S602\", \"shell=True 명령 인젝션 위험\")\n        self.generic_visit(node)\n\nlint = MiniLinter()\nlint.visit(ast.parse(SRC))\nfor f in sorted(lint.found):\n    print(*f)\n# → 3 B006 가변 기본 인자\n# → 6 E722 bare except\n# → 8 E711 None 비교는 is 사용\n# → 9 S307 eval 사용(보안)\n# → 10 S602 shell=True 명령 인젝션 위험\n~~~\n\n## 3. 복잡도 지표와 품질 게이트\n- McCabe 순환 복잡도 = 1 + 결정 지점 수. 단, 무엇을 결정 지점으로 셀지는 도구마다 다르다. 아래 ship 함수는 이 컨테이너에서 flake8 7.4.1(mccabe)이 7, Ruff C901이 6으로 보고했고, and/or까지 세면 9가 된다. 임계값은 도구 하나로 고정해 추세를 보는 데 쓴다.\n\n~~~python\nimport ast, textwrap\n\nSRC = textwrap.dedent('''\ndef ship(order):\n    if not order.items:\n        return \"empty\"\n    for item in order.items:\n        if item.qty <= 0 or item.price < 0:\n            raise ValueError(item)\n    while order.retry and not order.paid:\n        order.retry -= 1\n    try:\n        order.send()\n    except TimeoutError:\n        return \"later\"\n    return \"ok\" if order.paid else \"pending\"\ndef ping():\n    return \"pong\"\n''')\nDECISIONS = (ast.If, ast.For, ast.While, ast.ExceptHandler, ast.IfExp,\n             ast.comprehension, ast.match_case)\n\ndef mccabe(fn, count_boolops=False):\n    score = 1                                   # 직선 경로 하나에서 시작\n    for n in ast.walk(fn):\n        if isinstance(n, DECISIONS):\n            score += 1\n        elif count_boolops and isinstance(n, ast.BoolOp):\n            score += len(n.values) - 1          # 단락 평가도 분기로 셈\n    return score\n\nfuncs = [f for f in ast.parse(SRC).body if isinstance(f, ast.FunctionDef)]\nreport = {f.name: mccabe(f) for f in funcs}\nprint(report, mccabe(funcs[0], count_boolops=True))   # → {'ship': 7, 'ping': 1} 9\nLIMIT = 6\nfails = [k for k, v in report.items() if v > LIMIT]\nprint(\"gate:\", \"FAIL\" if fails else \"PASS\", fails)    # → gate: FAIL ['ship']\n# CI라면 sys.exit(1 if fails else 0) → 0이 아니면 머지 차단\n~~~\n\n## 4. 포맷터의 안전 장치\n- Black은 포맷 전후 AST가 같아야만 결과를 쓴다. 반대로 AST만으로는 포맷터를 만들 수 없다는 것도 아래에서 보인다(주석 소실).\n\n~~~python\nimport ast\nmessy = \"x = ( 1+2 )*3   # 합계\\nif x :\\n  print( 'a' )\\n\"\nfmt = 'x = (1 + 2) * 3  # 합계\\nif x:\\n    print(\"a\")\\n'\nwrong = 'x = 1 + 2 * 3  # 합계\\nif x:\\n    print(\"a\")\\n'\nsame = lambda a, b: ast.dump(ast.parse(a)) == ast.dump(ast.parse(b))\nprint(same(messy, fmt), same(messy, wrong))   # → True False\nnaive = ast.unparse(ast.parse(messy))\nprint(repr(naive))                             # → \"x = (1 + 2) * 3\\nif x:\\n    print('a')\"\nprint(\"주석 보존:\", \"#\" in naive, \"| 멱등:\", ast.unparse(ast.parse(naive)) == naive)\n# → 주석 보존: False | 멱등: True\n~~~\n\n## 5. 설계 판단: 도입 순서와 운영\n- 기존 코드베이스: 포맷터 일괄 적용 커밋을 따로 만들고 git blame 무시 목록(.git-blame-ignore-revs)에 등록 → 린트는 적은 규칙 집합으로 시작해 점진 확대(per-file-ignores, 기준선) → 타입 검사는 모듈 단위 strict 확대.\n- 게이트 구성: pre-commit(빠름·우회 가능) + CI(전체·우회 불가). 도구 버전은 잠금 파일·훅 rev로 고정한다. 리뷰 체크리스트는 기계가 못 보는 것(설계·이름·경계 조건·오류 처리·테스트 의도)에 집중한다.\n\n## 6. 버전별 변화·최신 동향\n- Black 26.1.0(2026.1): 2026 안정 스타일(임포트 뒤 빈 줄 1개 강제, as 없는 except 다중 예외의 괄호 제거 등). Ruff: 900개 이상 규칙.\n- 타입 검사기 경쟁: Astral의 ty 1.0(2026.12, 프로덕션 사용 권장 발표), Meta의 pyrefly, mypy, pyright. pre-commit 호환 Rust 구현 prek(CPython 등 채택).\n\n> 기술사 포인트: 정적 분석을 \"포맷·린트·타입·복잡도·보안\" 계층표로 제시하고, 린터=AST 방문자, 포맷터=CST + AST 동등성 검사라는 내부 원리, pre-commit(조기 피드백)과 CI(강제 게이트)의 역할 분담으로 답안을 구성한다.",
 "sum": "포맷터는 의미 보존(AST 동등성 검사)과 멱등성을 전제로 배치를 자동화하고, 린터는 AST 방문자로 버그 냄새를 진단한다. Ruff는 Rust 단일 파싱으로 flake8·isort·Bandit 규칙 등을 통합했고, 타입 검사·복잡도·보안 분석을 계층적으로 더한다. pre-commit은 빠른 조기 피드백, CI 게이트는 우회 불가한 강제 관문으로 역할을 나눈다.",
 "essay": {
  "q": "파이썬 코드 품질 관리에 대하여 가. 포맷터와 린터의 역할 및 동작 원리(AST·CST) 나. 순환 복잡도와 보안 정적 분석의 원리·한계 다. pre-commit 훅과 CI 품질 게이트를 이용한 품질 관리 체계 구축 방안을 설명하시오.",
  "intro": "사람의 리뷰는 비싸고 일관성이 낮으므로, 기계가 판정 가능한 품질 기준은 자동화해 리뷰를 설계 논의에 집중시켜야 한다.",
  "body": [
   "포맷터(Black·ruff format): CST 기반, AST 동등성·멱등성 검사 / 린터(Ruff·flake8·pylint): AST 방문자, 규칙 체계, 자동 수정",
   "순환 복잡도 V(G)=E−N+2P, 결정 지점, 도구별 차이와 인지 복잡도 보완 / Bandit·Ruff S: 패턴 탐지, taint 미추적 오탐·미탐",
   "타입 검사기(mypy·pyright·ty) 점진 도입, 규칙 기준선과 점진 확대",
   "pre-commit(변경 파일·빠름·우회 가능) + CI 게이트(전체·강제), 버전 고정, 리뷰 체크리스트"
  ],
  "concl": "도구 선택보다 \"같은 버전·같은 설정을 로컬과 CI에서 강제\"하는 운영 체계가 핵심이며, 통합 도구(Ruff)로 단순화하는 것이 현재 추세다.",
  "kw": [
   "포맷터",
   "린터",
   "AST",
   "CST",
   "멱등성",
   "순환 복잡도",
   "Bandit",
   "pre-commit",
   "품질 게이트"
  ]
 },
 "rel": [
  "eg-typing",
  "eg-testing",
  "eg-security"
 ]
},
{
 "id": "eg-packaging",
 "s": "eg",
 "area": "패키징·배포",
 "title": "패키징과 pyproject.toml",
 "kw": [
  "sdist·wheel",
  "휠 태그",
  "PEP 517·518",
  "pyproject.toml(PEP 621)",
  "빌드 백엔드",
  "엔트리 포인트",
  "Trusted Publishing",
  "증명(PEP 740)"
 ],
 "cues": [
  [
   "sdist와 wheel의 차이, 그리고 설치 시 wheel이 선호되는 이유는?",
   "① sdist(.tar.gz)는 소스 + pyproject.toml로, 설치하려면 빌드 백엔드를 실행해야 한다(임의 코드 실행, 컴파일러 필요). ② wheel(.whl)은 이미 빌드된 zip 아카이브로 .dist-info(METADATA·WHEEL·RECORD·entry_points.txt)를 포함하며, 설치는 압축을 풀어 정해진 위치에 복사하고 RECORD 해시를 검증하는 것뿐이다. ③ 그래서 wheel은 빠르고 재현 가능하며 빌드 시 코드 실행이 없어 안전하다. 배포 시 sdist와 플랫폼별 wheel을 함께 올리는 것이 관례다."
  ],
  [
   "휠 파일명 numpy-2.3.0-cp313-cp313-manylinux_2_28_x86_64.whl의 태그를 해석하라.",
   "형식은 {배포명}-{버전}(-{빌드})-{파이썬 태그}-{ABI 태그}-{플랫폼 태그}.whl(PEP 427·425). ① cp313: CPython 3.13 전용 ② cp313 ABI: 3.13 버전별 C ABI(free-threaded는 cp313t) ③ manylinux_2_28_x86_64: glibc 2.28 이상 x86-64 리눅스(PEP 600). py3-none-any는 순수 파이썬, cp312-abi3는 안정 ABI로 3.12 이상 모두 호환이다. 태그 자리에 점(.)으로 여러 값을 쓰면 압축 태그 집합이다."
  ],
  [
   "PEP 518과 PEP 517은 각각 무엇을 해결했나? 프런트엔드와 백엔드의 분리란?",
   "① PEP 518: pyproject.toml의 [build-system] requires로 빌드 의존성을 선언 → setup.py를 실행하기 전에 무엇이 필요한지 알 수 없던 \"닭과 달걀\" 문제 해결, 격리된 빌드 환경. ② PEP 517: build-backend가 노출하는 표준 훅(build_wheel, build_sdist, get_requires_for_build_wheel, prepare_metadata_for_build_wheel)을 정의 → pip·build·uv(프런트엔드)가 setuptools·hatchling 등(백엔드)을 같은 방식으로 호출. ③ PEP 660이 편집 가능 설치 훅(build_editable)을 추가했고, pip 25.3(2025.10)은 PEP 517이 아닌 빌드와 setup.py develop 방식 편집 설치를 제거했다."
  ],
  [
   "PEP 621의 [project] 테이블은 무엇을 표준화했고, dynamic은 언제 쓰는가?",
   "① 이름·버전·설명·requires-python·dependencies·optional-dependencies·scripts·entry-points 등 핵심 메타데이터를 도구 독립적인 정적 선언으로 표준화했다. 정적이면 빌드 없이도 도구가 메타데이터를 읽을 수 있다. ② 버전을 git 태그에서 얻는 경우처럼 빌드 시 계산해야 하는 필드는 dynamic = [\"version\"]으로 명시하고 백엔드가 채운다. ③ PEP 639(메타데이터 2.4)로 license = \"MIT\" 같은 SPDX 식과 license-files가 도입되고 License 분류자는 폐기 예정이 되었다."
  ],
  [
   "빌드 백엔드(setuptools·hatchling·flit-core·uv_build·maturin)는 어떤 기준으로 고르는가?",
   "① 순수 파이썬 단순 라이브러리: flit-core, uv_build(매우 빠름, 순수 파이썬만 지원), hatchling(빌드 훅·유연한 파일 선택). ② C 확장·레거시 설정: setuptools(가장 넓은 호환), CMake 기반이면 scikit-build-core, Meson이면 meson-python. ③ Rust 확장(PyO3): maturin. ④ 백엔드는 build-system.requires에 상한 포함 버전 범위로 고정해 빌드 재현성을 지킨다."
  ],
  [
   "PyPI Trusted Publishing과 증명(attestations, PEP 740)은 어떻게 공급망을 보호하는가?",
   "① Trusted Publishing: 장기 API 토큰 대신 CI(GitHub Actions·GitLab CI/CD·Google Cloud 등)의 OIDC 신원 토큰을 PyPI가 검증하고 단기 업로드 토큰을 발급 → 토큰 유출 위험 제거. ② PEP 740 증명(2024.11 PyPI 지원): Sigstore로 서명해 각 배포 파일을 소스 저장소·워크플로·커밋에 묶는다. Trusted Publishing이 전제이며 pypa/gh-action-pypi-publish는 기본으로 생성·업로드한다. ③ 사용자는 \"이 휠이 이 저장소의 이 워크플로에서 만들어졌다\"를 검증할 수 있다."
  ]
 ],
 "notes": "## 1. 개념: 배포 형식과 표준의 계층\n| 구분 | sdist | wheel |\n|---|---|---|\n| 형식 | .tar.gz (소스 + pyproject.toml + PKG-INFO) | .whl = zip (+ .dist-info) |\n| 설치 시 | 빌드 백엔드 실행(코드 실행, 컴파일러) | 압축 해제 + RECORD 해시 검증 |\n| 플랫폼 | 무관 | 태그로 명시(py3-none-any, cp313-cp313-manylinux_...) |\n| 용도 | 원천·재빌드, 배포판 패키징 | 빠르고 재현 가능한 설치 |\n\n- 표준 계층: 빌드 의존성 선언(PEP 518) → 빌드 인터페이스(PEP 517, 편집 설치 PEP 660) → 메타데이터 선언(PEP 621, 라이선스 PEP 639) → 결과물 형식(wheel PEP 427, 태그 PEP 425, manylinux PEP 600) → 배포·검증(Trusted Publishing, PEP 740).\n\n## 2. 동작 원리: 프런트엔드가 백엔드 훅을 부른다\n- pip·build·uv(프런트엔드)는 pyproject.toml의 [build-system]을 읽어 격리 환경에 requires를 설치하고, build-backend 객체의 훅을 소스 트리 루트에서 호출한다. 백엔드는 wheel을 만들어 파일명을 돌려줄 뿐이다. 아래는 트리 내 백엔드(backend-path)로 그 계약을 재현하고, 설치기 역할(압축 해제)과 엔트리 포인트 탐색까지 이어 본다.\n\n~~~python\nimport base64, hashlib, importlib, os, pathlib, sys, tempfile, tomllib, zipfile\n\nproj = pathlib.Path(tempfile.mkdtemp())\n(proj / \"pyproject.toml\").write_text('''\n[build-system]\nrequires = []\nbuild-backend = \"tinyback\"\nbackend-path = [\"_build\"]\n[project]\nname = \"hello-cli\"\nversion = \"0.1.0\"\nrequires-python = \">=3.11\"\nlicense = \"MIT\"\n[project.scripts]\nhello = \"hello_cli:main\"\n''')\n(proj / \"src/hello_cli\").mkdir(parents=True)\n(proj / \"src/hello_cli/__init__.py\").write_text(\"def main():\\n    return 'hi from hello'\\n\")\n(proj / \"_build\").mkdir()\n(proj / \"_build/tinyback.py\").write_text('''\nimport base64, hashlib, pathlib, tomllib, zipfile\ndef get_requires_for_build_wheel(config_settings=None):\n    return []\ndef build_wheel(wheel_directory, config_settings=None, metadata_directory=None):\n    p = tomllib.loads(pathlib.Path(\"pyproject.toml\").read_text())[\"project\"]\n    dist = p[\"name\"].replace(\"-\", \"_\"); di = f\"{dist}-{p['version']}.dist-info\"\n    files = {f\"{dist}/__init__.py\": pathlib.Path(f\"src/{dist}/__init__.py\").read_bytes(),\n             f\"{di}/METADATA\": f\"Metadata-Version: 2.4\\\\nName: {p['name']}\\\\nVersion: {p['version']}\\\\nLicense-Expression: {p['license']}\\\\n\".encode(),\n             f\"{di}/WHEEL\": b\"Wheel-Version: 1.0\\\\nRoot-Is-Purelib: true\\\\nTag: py3-none-any\\\\n\",\n             f\"{di}/entry_points.txt\": \"\".join(f\"[console_scripts]\\\\n{k} = {v}\\\\n\" for k, v in p[\"scripts\"].items()).encode()}\n    rec = lambda d: base64.urlsafe_b64encode(hashlib.sha256(d).digest()).rstrip(b\"=\").decode()\n    name = f\"{dist}-{p['version']}-py3-none-any.whl\"\n    with zipfile.ZipFile(pathlib.Path(wheel_directory) / name, \"w\") as z:\n        for n, d in files.items():\n            z.writestr(n, d)\n        z.writestr(f\"{di}/RECORD\", \"\".join(f\"{n},sha256={rec(d)},{len(d)}\\\\n\" for n, d in files.items()) + f\"{di}/RECORD,,\\\\n\")\n    return name\n''')\n# 프런트엔드: [build-system]을 읽고 훅 호출\ncfg = tomllib.loads((proj / \"pyproject.toml\").read_text())[\"build-system\"]\nsys.path[:0] = [str(proj / p) for p in cfg[\"backend-path\"]]\nos.chdir(proj)\nbackend = importlib.import_module(cfg[\"build-backend\"])\nprint(backend.get_requires_for_build_wheel())     # → []\n(proj / \"dist\").mkdir()\nwhl = proj / \"dist\" / backend.build_wheel(str(proj / \"dist\"))\nprint(whl.name)                                   # → hello_cli-0.1.0-py3-none-any.whl\n# 설치기: RECORD 해시 검증 후 압축 해제\nwith zipfile.ZipFile(whl) as z:\n    for line in z.read(\"hello_cli-0.1.0.dist-info/RECORD\").decode().split():\n        name, digest, _ = line.split(\",\")\n        if digest:\n            calc = base64.urlsafe_b64encode(hashlib.sha256(z.read(name)).digest()).rstrip(b\"=\").decode()\n            assert digest == \"sha256=\" + calc, name\n    z.extractall(proj / \"site\")\nsys.path.insert(0, str(proj / \"site\"))\nfrom importlib.metadata import entry_points, metadata\nprint(metadata(\"hello-cli\")[\"License-Expression\"])  # → MIT\nep, = entry_points(group=\"console_scripts\", name=\"hello\")\nprint(ep.value, \"→\", ep.load()())                  # → hello_cli:main → hi from hello\n~~~\n\n- 실제 설치기는 console_scripts 항목마다 bin/hello 같은 실행 래퍼를 생성한다. entry-points는 플러그인 탐색(pytest 플러그인 등)에도 쓰이는 범용 메커니즘이다.\n\n## 3. 휠 태그와 호환성 판정\n~~~python\nimport sys, sysconfig\n\ndef parse_wheel(fn):                     # {name}-{ver}(-{build})?-{py}-{abi}-{plat}.whl\n    name, ver, *build, py, abi, plat = fn[:-4].split(\"-\")\n    return name, ver, py.split(\".\"), abi.split(\".\"), plat.split(\".\")\n\nprint(parse_wheel(\"numpy-2.3.0-cp313-cp313-manylinux_2_27_x86_64.manylinux_2_28_x86_64.whl\")[2:])\n# → (['cp313'], ['cp313'], ['manylinux_2_27_x86_64', 'manylinux_2_28_x86_64'])\nminor = sys.version_info.minor\nft = bool(sysconfig.get_config_var(\"Py_GIL_DISABLED\"))   # free-threaded 빌드?\nme = f\"cp3{minor}\" + (\"t\" if ft else \"\")\nprint(me, sysconfig.get_platform())       # 예: cp313 linux-x86_64\n\ndef ok(fn, plats=(\"manylinux_2_28_x86_64\", \"linux_x86_64\", \"any\")):\n    _, _, pys, abis, ps = parse_wheel(fn)\n    def py_abi(p, a):\n        if a == \"none\" and p in (\"py3\", f\"py3{minor}\", me):\n            return True                                   # 순수 파이썬\n        if a == me and p == me:\n            return True                                   # 이 버전 전용 확장\n        return a == \"abi3\" and not ft and p.startswith(\"cp3\") and int(p[3:]) <= minor\n    return any(py_abi(p, a) for p in pys for a in abis) and any(p in plats for p in ps)\n\nfor fn in [\"pkg-1.0-py3-none-any.whl\", \"pkg-1.0-cp312-abi3-manylinux_2_28_x86_64.whl\",\n           \"pkg-1.0-cp313-cp313-win_amd64.whl\", \"pkg-1.0-cp314-abi3-manylinux_2_28_x86_64.whl\"]:\n    print(ok(fn), end=\" \")                 # → True True False False\n~~~\n- 실제 판정은 packaging.tags가 우선순위 목록을 만들어 가장 구체적인 휠부터 고른다. free-threaded 빌드는 abi3 휠을 못 쓴다(3.15의 abi3t 전까지).\n\n## 4. 설계 판단: 백엔드·버전·배포\n| 상황 | 권장 백엔드 |\n|---|---|\n| 순수 파이썬, 단순 | uv_build, flit-core, hatchling |\n| 빌드 훅·파일 선택 유연성 | hatchling |\n| C/C++ 확장, 레거시 | setuptools, scikit-build-core, meson-python |\n| Rust 확장(PyO3) | maturin |\n\n- src 레이아웃: 설치하지 않은 소스를 실수로 임포트하는 것을 막아 \"설치된 패키지로 테스트\"를 강제한다. 라이브러리는 dependencies에 넓은 하한(상한 남용 금지), 애플리케이션은 잠금 파일로 고정(eg-env).\n- 배포: CI에서 sdist + 휠(cibuildwheel로 플랫폼 행렬) 빌드 → Trusted Publishing으로 업로드 → 증명 자동 첨부.\n\n## 5. 버전별 변화·최신 동향\n- 코어 메타데이터 2.4(PEP 639 라이선스 식), 2.5(PEP 794 Import-Name), 2.6(PEP 808, 2026.5). PEP 770(2025.4 최종): 휠의 .dist-info/sboms에 SBOM 포함.\n- pip 25.3(2025.10): PEP 517 아닌 빌드·setup.py develop 편집 설치 제거. PyPI 증명(PEP 740) 2024.11 지원. uv_build는 순수 파이썬 전용 빠른 백엔드.\n\n> 기술사 포인트: \"선언(518·621) → 인터페이스(517·660) → 산출물(427·425·600) → 배포 신뢰(Trusted Publishing·740·770)\"의 표준 계층도로 답안을 구성하고, wheel이 설치 시 코드 실행을 없애 재현성과 보안을 동시에 얻는다는 점을 핵심 논거로 삼는다.",
 "sum": "wheel은 미리 빌드된 zip 아카이브라 설치가 압축 해제와 RECORD 해시 검증으로 끝나며, 태그(파이썬·ABI·플랫폼)로 호환성을 표시한다. PEP 518·517은 빌드 의존성 선언과 프런트엔드·백엔드 훅 인터페이스를 표준화했고, PEP 621은 [project] 정적 메타데이터를 통일했다. 배포는 Trusted Publishing(OIDC)과 PEP 740 증명으로 토큰 유출 위험을 없애고 출처를 검증 가능하게 한다.",
 "essay": {
  "q": "파이썬 패키징 체계에 대하여 가. sdist와 wheel의 구조 및 휠 태그 해석 나. PEP 517·518·621에 의한 빌드 시스템 분리와 pyproject.toml 구성 다. PyPI 배포 시 Trusted Publishing과 증명(PEP 740)을 통한 공급망 보안 방안을 설명하시오.",
  "intro": "setup.py 실행 중심의 패키징은 빌드 의존성 불명확·임의 코드 실행·도구 종속 문제가 있어 pyproject.toml 기반 표준 계층으로 재편되었다.",
  "body": [
   "sdist(소스·빌드 필요) vs wheel(zip·.dist-info·RECORD 해시), 태그 {python}-{abi}-{platform}, abi3·manylinux·free-threaded t 접미사",
   "PEP 518 build-system.requires·격리 빌드, PEP 517 훅(build_wheel 등)과 프런트엔드/백엔드 분리, PEP 660 편집 설치",
   "PEP 621 [project] 정적 메타데이터·dynamic, PEP 639 라이선스 식, 엔트리 포인트, 백엔드 선택표",
   "Trusted Publishing(OIDC 단기 토큰), PEP 740 Sigstore 증명(저장소·워크플로·커밋 결속), PEP 770 SBOM"
  ],
  "concl": "패키징은 \"선언적 메타데이터 + 교체 가능한 백엔드 + 검증 가능한 배포\"로 수렴했으며, 조직은 CI 빌드·Trusted Publishing·증명 검증을 표준 파이프라인으로 채택해야 한다.",
  "kw": [
   "wheel",
   "sdist",
   "휠 태그",
   "PEP 517",
   "PEP 518",
   "PEP 621",
   "빌드 백엔드",
   "Trusted Publishing",
   "PEP 740"
  ]
 },
 "rel": [
  "eg-env",
  "eg-release",
  "rt-native"
 ]
},
{
 "id": "eg-env",
 "s": "eg",
 "area": "패키징·배포",
 "title": "가상환경과 의존성 관리",
 "kw": [
  "venv·pyvenv.cfg",
  "sys.prefix·base_prefix",
  "의존성 해석기",
  "잠금 파일",
  "pylock.toml(PEP 751)",
  "uv",
  "PEP 668",
  "컨테이너 이미지"
 ],
 "cues": [
  [
   "venv는 어떤 원리로 격리된 환경을 만드는가? (pyvenv.cfg, sys.prefix)",
   "① venv(PEP 405, 3.3)는 인터프리터를 복사하거나 심볼릭 링크하고 그 옆(또는 한 단계 위)에 pyvenv.cfg(home, include-system-site-packages, version 등)를 둔다. ② 시작 시 site 모듈이 pyvenv.cfg를 발견하면 sys.prefix를 가상환경 디렉터리로, sys.base_prefix는 원래 설치 위치로 두고 site-packages를 환경 내부 경로로 바꾼다. ③ 따라서 sys.prefix != sys.base_prefix가 가상환경 판별식이며, activate는 PATH만 바꾸는 편의 스크립트일 뿐 격리의 핵심이 아니다."
  ],
  [
   "pip의 의존성 해석기는 어떻게 동작하며, 충돌 시 무엇을 하는가?",
   "① pip 20.3(2020)부터 기본인 resolvelib 기반 백트래킹 해석기는 요구사항마다 후보 버전을 최신부터 시도하고, 각 후보의 메타데이터에서 하위 의존을 얻어 제약을 누적한다. ② 이미 고른 버전과 충돌하면 되돌아가(backtrack) 다른 후보를 고른다. 일반적으로 NP-완전 문제라 최악의 경우 오래 걸린다. ③ 메타데이터를 얻으려 sdist 빌드가 필요할 수 있어 느려지며, 해법이 없으면 ResolutionImpossible로 충돌 경로를 보고한다. 제약 파일(-c)로 탐색 공간을 줄인다."
  ],
  [
   "requirements.txt와 잠금 파일의 차이, 잠금 파일이 재현성을 보장하는 조건은?",
   "① requirements.txt는 형식상 pip 옵션이 섞인 설치 목록일 뿐 표준이 아니며, 직접 의존만 적으면 전이 의존 버전이 시점마다 바뀐다. ② 잠금 파일은 전이 의존까지 정확한 버전·출처·해시를 기록해 해석 없이 같은 산출물을 설치하게 한다. ③ 재현성 조건: 모든 패키지 고정 + 아티팩트 해시 검증(--require-hashes) + 같은 인덱스 + 인터프리터·플랫폼 마커 고려 + 빌드가 필요 없는 휠 사용."
  ],
  [
   "PEP 751 pylock.toml은 무엇이며 현재 도구 지원은?",
   "① 2025.4 승인된 표준 잠금 파일 형식으로, 파일명은 pylock.toml 또는 pylock.<이름>.toml. lock-version, requires-python, environments(마커), created-by, [[packages]](name·version·marker)와 휠별 url/path·hashes를 담는다. ② 설치기는 해석 없이 기록된 파일 중에서 오프라인으로 선택하도록 설계됐다. ③ 지원: pip 25.1(2025.4) 실험적 pip lock, pip 26.1(2026.4) -r로 pylock.toml 읽기(실험적), uv는 uv export --format pylock.toml. uv.lock·poetry.lock 같은 도구 고유 형식은 여전히 공존한다."
  ],
  [
   "pip·pip-tools·Poetry·PDM·uv·conda를 비교하라.",
   "① pip: 표준 설치기, 해석기 포함, 프로젝트 관리 없음. ② pip-tools: pip-compile로 requirements.in → 고정·해시된 requirements.txt. ③ Poetry: 프로젝트·의존성·빌드·배포 통합, poetry.lock, 2.0(2025.1)부터 [project] 표준 지원. ④ PDM: 표준 친화 통합 관리자. ⑤ uv(Astral, Rust): pip 호환 인터페이스 + 프로젝트 관리, 크로스 플랫폼 범용 uv.lock, 파이썬 버전 설치, 매우 빠름. ⑥ conda: 파이썬 밖의 바이너리(CUDA, BLAS, 컴파일러)까지 관리하는 언어 중립 패키지·환경 관리자(conda-forge)."
  ],
  [
   "PEP 668 \"외부 관리 환경\"은 무엇을 막으며 올바른 대응은?",
   "① 배포판이 관리하는 시스템 파이썬의 stdlib 디렉터리에 EXTERNALLY-MANAGED 파일을 두면 pip가 그 환경에 대한 설치를 거부한다(pip 23.0+ 지원, Debian 12·Ubuntu 23.04 등 적용). ② 목적은 apt/dnf가 설치한 파이썬 패키지와 pip 설치가 섞여 OS 도구가 깨지는 것을 막는 것이다. ③ 대응: 가상환경(venv, uv venv), 애플리케이션은 pipx·uv tool, 시스템 패키지는 배포판 패키지 사용. --break-system-packages는 최후 수단이다."
  ],
  [
   "파이썬 애플리케이션 컨테이너 이미지를 만들 때의 핵심 전략은?",
   "① 다단계 빌드: 빌드 단계에서 잠금 파일로 의존성을 venv(/opt/venv 등)에 설치하고, 런타임 단계는 slim 베이스에 venv만 복사해 컴파일러를 제외한다. ② 레이어 캐시: 잠금 파일을 먼저 복사해 의존성 레이어를 분리하고 소스는 나중에 복사한다(uv sync --locked, 캐시 마운트). ③ 재현성·보안: 해시 고정, 베이스 이미지 다이제스트 고정, 비루트 사용자, SBOM·취약점 스캔. ④ alpine(musl)은 musllinux 휠이 없으면 소스 빌드가 발생하므로 보통 glibc 기반 slim을 쓴다."
  ]
 ],
 "notes": "## 1. 개념: 왜 환경을 격리하고 잠그는가\n- 문제: 프로젝트마다 필요한 버전이 다르고(격리 필요), 같은 요구사항이라도 시점마다 설치 결과가 달라진다(잠금 필요). 해법 계층: 가상환경(어디에 설치?) → 해석기(무엇을 설치?) → 잠금 파일(언제나 같은 것을 설치) → 컨테이너(OS까지 고정).\n\n## 2. 동작 원리: venv는 경로 트릭이다\n- venv는 파이썬을 다시 설치하지 않는다. 인터프리터 옆의 pyvenv.cfg를 site 모듈이 발견하면 sys.prefix를 가상환경으로 바꾸고, sys.base_prefix는 원래 설치(표준 라이브러리 위치)를 가리키게 둔다. site-packages만 환경 전용이 된다.\n\n~~~python\nimport json, pathlib, subprocess, sys, tempfile, venv\n\nroot = pathlib.Path(tempfile.mkdtemp()) / \".venv\"\nvenv.create(root, with_pip=False)             # python -m venv --without-pip\ncfg = dict(l.split(\" = \", 1) for l in (root / \"pyvenv.cfg\").read_text().splitlines() if \" = \" in l)\nprint(sorted(cfg))\n# → ['command', 'executable', 'home', 'include-system-site-packages', 'version']\nprint(cfg[\"include-system-site-packages\"])    # → false\n\nprobe = (\"import sys, json, sysconfig; print(json.dumps([sys.prefix, sys.base_prefix,\"\n         \" sysconfig.get_path('purelib')]))\")\npy = root / \"bin\" / \"python\"                  # Windows는 Scripts\\python.exe\nprefix, base, purelib = json.loads(subprocess.run([py, \"-I\", \"-c\", probe],\n                                   capture_output=True, text=True, check=True).stdout)\nprint(prefix == str(root), base == sys.base_prefix)    # → True True\nprint(prefix != base)                         # → True  (가상환경 판별식)\nprint(pathlib.Path(purelib).relative_to(root).parts[0])  # → lib  (환경 전용 site-packages)\n~~~\n\n## 3. 의존성 해석: 백트래킹 탐색\n- pip(resolvelib)·uv(PubGrub 계열) 모두 \"후보 선택 → 하위 의존 추가 → 충돌 시 되돌아가기\"를 한다. 아래 가짜 인덱스에서 최신 orm 2가 util 1을 요구해 web 3(util 2 요구)과 충돌하자 orm 1로 되돌아간다.\n\n~~~python\nINDEX = {   # 패키지 → {버전: {의존: 허용 버전 집합}}\n    \"app\":  {1: {\"web\": {2, 3}, \"orm\": {1, 2}}},\n    \"web\":  {3: {\"util\": {2}}, 2: {\"util\": {1, 2}}},\n    \"orm\":  {2: {\"util\": {1}}, 1: {\"util\": {1, 2}}},\n    \"util\": {2: {}, 1: {}},\n}\ntrace = []\n\ndef resolve(pending, pinned):\n    if not pending:\n        return pinned\n    name, allowed = pending[0]\n    if name in pinned:                                  # 이미 고른 버전이 제약을 만족?\n        return resolve(pending[1:], pinned) if pinned[name] in allowed else None\n    for v in sorted(INDEX[name], reverse=True):         # 최신부터\n        if v not in allowed:\n            continue\n        trace.append(f\"{name}=={v}\")\n        got = resolve(pending[1:] + list(INDEX[name][v].items()), {**pinned, name: v})\n        if got:\n            return got\n        trace.append(f\"backtrack {name}=={v}\")\n    return None\n\nprint(resolve([(\"app\", {1})], {}))     # → {'app': 1, 'web': 3, 'orm': 1, 'util': 2}\nprint(trace)\n# → ['app==1', 'web==3', 'orm==2', 'util==2', 'backtrack util==2', 'backtrack orm==2', 'orm==1', 'util==2']\n~~~\n\n## 4. 잠금 파일: 해석을 한 번만, 검증은 매번\n- 잠금 파일은 해석 결과(전이 의존 포함)와 아티팩트 해시를 기록한다. 설치기는 다시 해석하지 않고, 받은 파일의 해시가 다르면 설치를 거부한다. 아래는 PEP 751 형식의 축약판이다.\n\n~~~python\nimport hashlib, pathlib, tempfile, tomllib\n\nd = pathlib.Path(tempfile.mkdtemp())\nart = d / \"util-2.0-py3-none-any.whl\"\nart.write_bytes(b\"pretend wheel bytes\")\n(d / \"pylock.toml\").write_text(f'''\nlock-version = \"1.0\"\nrequires-python = \">=3.11\"\ncreated-by = \"demo\"\n[[packages]]\nname = \"util\"\nversion = \"2.0\"\n[[packages.wheels]]\nname = \"{art.name}\"\npath = \"{art.name}\"\nhashes = {{sha256 = \"{hashlib.sha256(art.read_bytes()).hexdigest()}\"}}\n''')\n\ndef install_from_lock(lockfile):\n    data = tomllib.loads(lockfile.read_text())\n    assert data[\"lock-version\"].split(\".\")[0] == \"1\"    # 모르는 주 버전이면 오류\n    for pkg in data[\"packages\"]:\n        for w in pkg[\"wheels\"]:\n            blob = (lockfile.parent / w[\"path\"]).read_bytes()\n            if hashlib.sha256(blob).hexdigest() != w[\"hashes\"][\"sha256\"]:\n                raise RuntimeError(f\"hash mismatch: {w['name']}\")\n            yield f\"{pkg['name']}=={pkg['version']}\"\n\nprint(list(install_from_lock(d / \"pylock.toml\")))   # → ['util==2.0']\nart.write_bytes(b\"tampered!\")                         # 공급망 변조 흉내\ntry:\n    list(install_from_lock(d / \"pylock.toml\"))\nexcept RuntimeError as e:\n    print(e)                                          # → hash mismatch: util-2.0-py3-none-any.whl\n~~~\n\n## 5. 도구 비교와 설계 판단\n| 도구 | 범위 | 잠금 | 특징 |\n|---|---|---|---|\n| pip + venv | 설치 | (실험적 pip lock) | 표준, 최소 구성 |\n| pip-tools | 고정 생성 | requirements.txt(해시) | 단순, 기존 pip 흐름 유지 |\n| Poetry | 프로젝트 전체 | poetry.lock | 2.0부터 [project] 지원 |\n| PDM | 프로젝트 전체 | pdm.lock | 표준 친화 |\n| uv | 프로젝트 + 파이썬 설치 | uv.lock(범용), pylock 내보내기 | Rust, 매우 빠름 |\n| conda | 언어 중립 바이너리 | environment/lock | CUDA·BLAS 등 비파이썬 의존 |\n\n- 라이브러리는 잠그지 않고 넓은 범위를 선언, 애플리케이션·서비스는 반드시 잠근다. 시스템 파이썬(PEP 668)에는 설치하지 않는다. 컨테이너는 다단계 빌드 + 잠금 기반 설치 + 비루트 + 베이스 다이제스트 고정이 기본형이다.\n\n## 6. 버전별 변화·최신 동향\n- PEP 751(2025.4 승인) pylock.toml. pip 25.1(2025.4): --group(PEP 735 의존성 그룹), 실험적 pip lock. pip 26.1(2026.4): pylock.toml을 -r로 읽기(실험적), 의존성 쿨다운. uv export --format pylock.toml 지원. PEP 723 인라인 스크립트 메타데이터(uv run 등).\n\n> 기술사 포인트: \"격리(venv: pyvenv.cfg·sys.prefix) → 해석(백트래킹, NP-완전) → 고정(잠금 파일·해시·PEP 751) → 봉인(컨테이너)\"의 4단 계층으로 재현성을 설명하고, 라이브러리와 애플리케이션의 버전 정책 차이를 견해로 덧붙인다.",
 "sum": "venv는 pyvenv.cfg를 발견한 site 모듈이 sys.prefix를 바꾸는 경로 트릭으로 site-packages만 격리한다. 해석기는 백트래킹으로 버전 제약을 풀고, 잠금 파일은 그 결과와 해시를 기록해 해석 없이 같은 산출물을 설치하게 하며 PEP 751 pylock.toml이 표준 형식이 되었다. 애플리케이션은 잠금 + 해시 검증 + 다단계 컨테이너로 재현성을 확보하고, 시스템 파이썬은 PEP 668에 따라 건드리지 않는다.",
 "essay": {
  "q": "파이썬 실행 환경의 재현성 확보에 대하여 가. 가상환경(venv)의 동작 원리 나. 의존성 해석기와 잠금 파일(PEP 751 pylock.toml)의 역할 및 도구 비교 다. PEP 668과 컨테이너 이미지 구성 전략을 포함한 운영 환경 의존성 관리 방안을 설명하시오.",
  "intro": "\"내 PC에서는 된다\" 문제는 설치 위치·버전 해석 시점·OS 계층의 비결정성에서 오며, 각 계층을 격리하고 고정해야 해결된다.",
  "body": [
   "venv: PEP 405, pyvenv.cfg(home·include-system-site-packages), site 모듈이 sys.prefix 변경, sys.base_prefix, activate는 PATH 편의",
   "해석기: resolvelib 백트래킹(pip 20.3), 충돌·ResolutionImpossible, 제약 파일 / 잠금: 전이 의존·해시·--require-hashes, PEP 751 필드와 pip·uv 지원",
   "도구 비교: pip·pip-tools·Poetry·PDM·uv·conda 범위와 잠금 형식, 라이브러리 vs 애플리케이션 정책",
   "PEP 668 EXTERNALLY-MANAGED, pipx·uv tool / 컨테이너: 다단계 빌드, 잠금 기반 설치, 레이어 캐시, 비루트, 다이제스트 고정, SBOM"
  ],
  "concl": "표준 잠금 형식(PEP 751)과 고속 통합 도구(uv)의 등장으로 재현성 확보 비용이 크게 낮아졌으므로, 모든 서비스에 잠금·해시 검증을 기본값으로 강제해야 한다.",
  "kw": [
   "venv",
   "pyvenv.cfg",
   "sys.prefix",
   "백트래킹",
   "잠금 파일",
   "pylock.toml",
   "해시 검증",
   "PEP 668",
   "다단계 빌드"
  ]
 },
 "rel": [
  "eg-packaging",
  "eg-release",
  "rt-import"
 ]
}
);
