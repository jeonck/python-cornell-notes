/* 파이썬 코딩 코넬 노트 데이터 (rt2) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "rt-profiling",
 "s": "rt",
 "area": "성능",
 "title": "프로파일링과 성능 측정",
 "kw": [
  "측정 우선",
  "timeit",
  "cProfile·pstats",
  "profiling.sampling(Tachyon)",
  "샘플링 vs 결정적",
  "tracemalloc",
  "perf·프레임 포인터",
  "벤치마크 함정"
 ],
 "cues": [
  [
   "성능 개선에서 \"측정 우선\" 원칙이 필요한 이유와 근거가 되는 법칙은?",
   "① 병목은 직관과 다른 곳에 있는 경우가 많다. ② 암달의 법칙: 전체 실행 시간 중 비율 p인 부분을 s배 빠르게 해도 전체 향상은 1/((1-p)+p/s)에 묶인다. 5%짜리 함수를 무한히 빠르게 해도 5%밖에 못 줄인다. ③ 그래서 프로파일로 핫스팟을 찾고, 고친 뒤 다시 재서 효과를 확인하는 루프를 돈다."
  ],
  [
   "결정적(deterministic) 프로파일러와 통계적 샘플링 프로파일러의 동작 차이와 장단점은?",
   "결정적(cProfile, 3.15 profiling.tracing)은 모든 함수 호출·반환 이벤트에 훅을 걸어 호출 횟수를 정확히 세지만, 호출이 잦은 작은 함수일수록 오버헤드가 커져 결과가 왜곡된다. 샘플링(3.15 profiling.sampling \"Tachyon\", py-spy)은 일정 주기로 스택을 찍어 비율을 추정하므로 횟수는 모르지만 오버헤드가 거의 없어 운영 프로세스에 붙여(attach) 쓸 수 있다."
  ],
  [
   "timeit이 time.time() 두 번 찍기보다 믿을 만한 이유는?",
   "① 기본 타이머가 time.perf_counter(단조·고해상도)다. ② number번 반복해 한 번의 측정 오차를 희석하고, repeat로 여러 세트를 잰다. ③ 측정 동안 GC를 끈다. ④ 문서 권장대로 평균이 아니라 최솟값을 대표로 쓴다: 잡음(다른 프로세스, 캐시 미스)은 시간을 늘리기만 하기 때문이다."
  ],
  [
   "3.15 profiling 패키지(PEP 799)의 구성과 기존 모듈의 처리는?",
   "profiling.tracing은 cProfile에서 옮겨 온 결정적 추적 프로파일러, profiling.sampling은 새 통계적 샘플링 프로파일러 Tachyon(최대 1,000,000 Hz, attach·run·dump 모드, wall/cpu/gil/exception 모드, pstats·collapsed·flamegraph·gecko·heatmap 출력)이다. cProfile은 하위 호환 별칭으로 남고, 순수 파이썬 profile 모듈은 폐기 예정으로 3.17에서 제거된다."
  ],
  [
   "tracemalloc으로 무엇을 알 수 있고 한계는?",
   "파이썬 메모리 할당자(PyMem/PyObject 계열)를 통과하는 할당을 할당 지점(파일·줄 트레이스백)별로 기록한다. get_traced_memory()로 현재·피크, take_snapshot()과 compare_to()로 두 시점 차이(누수 후보 줄)를 본다. 한계: 추적 오버헤드가 크고, 파이썬 할당자를 거치지 않는 C 라이브러리의 malloc은 보이지 않는다(-X tracemalloc, 3.4부터)."
  ],
  [
   "리눅스 perf로 파이썬 함수 이름이 보이게 하는 방법과 3.15의 변화는?",
   "3.12부터 -X perf / PYTHONPERFSUPPORT=1 / sys.activate_stack_trampoline(\"perf\")로 함수마다 작은 트램펄린을 만들고 perf map 파일에 기록해 py::함수명이 보이게 한다. 프레임 포인터 없는 빌드용으로 3.13에 -X perf_jit가 추가됐다. 3.15는 PEP 831로 CPython을 프레임 포인터 기본 활성(-fno-omit-frame-pointer)으로 빌드해 perf·eBPF 스택 해석이 쉬워졌다."
  ]
 ],
 "notes": "## 1. 개념: 추측하지 말고 재라\n- 성능 작업의 순서: ① 목표(지연·처리량·메모리)를 수치로 정한다 ② 프로파일로 핫스팟을 찾는다 ③ 고친다 ④ 같은 조건에서 다시 재 효과를 확인한다.\n- 암달의 법칙: 비율 p인 구간을 s배 빠르게 해도 전체는 1/((1-p)+p/s). 핫스팟이 아닌 곳을 최적화하면 효과가 없다.\n- 도구는 질문별로 다르다: \"이 두 줄 중 무엇이 빠른가\" → timeit, \"어디서 시간이 새는가\" → 프로파일러, \"메모리는 어디서 늘었나\" → tracemalloc, \"운영 중인 프로세스가 왜 느린가\" → 샘플링 프로파일러(attach).\n\n## 2. 동작 원리와 도구 비교\n| 도구 | 방식 | 오버헤드 | 강점 | 약점 |\n|---|---|---|---|---|\n| timeit | 같은 코드 반복 실행 | 해당 없음 | 마이크로벤치마크 | 실제 부하와 다름 |\n| cProfile·profiling.tracing | 호출·반환 이벤트 훅(결정적) | 큼(작은 함수 많을수록) | 정확한 호출 횟수·호출 관계 | 결과 왜곡, 운영 투입 곤란 |\n| profiling.sampling(3.15)·py-spy | 주기적 스택 샘플(통계적) | 거의 없음 | 실행 중 프로세스에 attach, 플레임그래프 | 짧은 함수 누락, 횟수 모름 |\n| perf(3.12+ -X perf) | OS 샘플링 + perf map | 낮음 | C 확장·커널까지 한 그래프 | 리눅스 전용, 설정 필요 |\n| tracemalloc | 할당자 훅 | 큼 | 할당 위치별 증가량 | C 라이브러리 malloc 미포함 |\n\n- 결정적 프로파일러는 인터프리터 이벤트에 C 콜백을 건다. 3.12부터 cProfile은 sys.monitoring(PEP 669)의 PROFILER 도구 슬롯을 쓴다(아래 예시에서 실행으로 확인).\n- 샘플링 프로파일러는 대상 프로세스의 메모리를 바깥에서 읽어 프레임 체인을 재구성한다. 대상 코드를 바꾸지 않아 오버헤드가 거의 없고, 대신 샘플 비율로 시간을 \"추정\"한다.\n\n~~~python\nimport timeit\n\ndata = list(range(100_000))\n\ndef py_loop():\n    s = 0\n    for x in data:\n        s += x\n    return s\n\ndef builtin():\n    return sum(data)\n\nassert py_loop() == builtin()\n# repeat로 여러 번 재고 최솟값을 대표값으로 삼는다(잡음은 한쪽으로만 더해지므로)\nt_loop = min(timeit.repeat(py_loop, number=20, repeat=5))\nt_sum = min(timeit.repeat(builtin, number=20, repeat=5))\nratio = t_loop / t_sum\nprint(f'예: 루프 {t_loop:.4f}s, sum {t_sum:.4f}s, {ratio:.1f}배')   # 예: 루프 0.0367s, sum 0.0071s, 5.2배\nassert ratio > 2\nprint('내장 sum이 더 빠름:', ratio > 2)   # → 내장 sum이 더 빠름: True\n~~~\n\n## 3. cProfile·pstats: 정확한 호출 횟수\n- ncalls가 \"5919/3\"처럼 나오면 전체 호출/원시(재귀가 아닌) 호출이다. tottime은 함수 자신, cumtime은 하위 호출 포함.\n\n~~~python\nimport cProfile, pstats, sys\n\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\n\npr = cProfile.Profile()\npr.enable()\ntool = sys.monitoring.get_tool(sys.monitoring.PROFILER_ID)\nfor _ in range(3):\n    fib(15)\npr.disable()\nprint(tool)                                   # → cProfile (sys.monitoring 도구로 등록됨)\n\nst = pstats.Stats(pr)\nfor (file, line, name), (cc, nc, tt, ct, callers) in st.stats.items():\n    if name == 'fib':\n        print('원시 호출', cc, '전체 호출', nc)   # → 원시 호출 3 전체 호출 5919\n~~~\n\n## 4. 샘플링과 메모리\n- 3.15 Tachyon은 별도 프로세스에서 스택을 읽는다. collapsed 출력은 \"프레임;프레임 샘플수\" 한 줄 형식이라 FlameGraph·speedscope에 바로 넣을 수 있다. 이전 버전에서는 py-spy(Rust 구현, attach 방식)가 같은 역할을 해 왔다.\n\n~~~python\n# Python 3.15\nimport os, subprocess, sys, tempfile\n\nTARGET = '''\ndef hot():\n    s = 0\n    for i in range(4_000_000):\n        s += i * i\n    return s\nhot()\n'''\nwith tempfile.TemporaryDirectory() as d:\n    script, out = os.path.join(d, 't.py'), os.path.join(d, 'stacks.txt')\n    with open(script, 'w') as f:\n        f.write(TARGET)\n    r = subprocess.run([sys.executable, '-m', 'profiling.sampling', 'run',\n                        '-r', '2khz', '--collapsed', '-o', out, script],\n                       capture_output=True, text=True, timeout=25)\n    assert r.returncode == 0, r.stderr\n    lines = open(out).read().splitlines()\n\ntotal = sum(int(l.rsplit(' ', 1)[1]) for l in lines)\nhot = sum(int(l.rsplit(' ', 1)[1]) for l in lines if 'hot' in l)\nprint(f'예: 샘플 {total}개 중 hot {hot}개')    # 예: 샘플 328개 중 hot 328개\nprint('hot이 대부분:', hot / total > 0.8)      # → hot이 대부분: True\n~~~\n\n~~~python\nimport tracemalloc\n\ndef peak_of(fn, n):\n    tracemalloc.start()\n    fn(n)\n    _, peak = tracemalloc.get_traced_memory()\n    tracemalloc.stop()\n    return peak\n\npl = peak_of(lambda n: sum([i * i for i in range(n)]), 200_000)\npg = peak_of(lambda n: sum(i * i for i in range(n)), 200_000)\nprint(f'예: 리스트 피크 {pl/1024:.0f} KiB, 제너레이터 피크 {pg/1024:.1f} KiB')  # 예: 7835 KiB, 0.5 KiB\nprint('리스트 피크가 20배 이상:', pl > 20 * pg)   # → 리스트 피크가 20배 이상: True\n~~~\n\n## 5. 벤치마크 함정\n- 워밍업 무시: 3.11+ 적응형 특수화는 몇 번 실행된 뒤에야 특수화 명령으로 바뀐다. 첫 호출만 재면 느리게 나온다.\n- 평균·단일 측정 신뢰, 노트북 터보 클럭·다른 부하, 입력이 너무 작아 캐시에 다 들어가는 경우, 결과를 쓰지 않아 측정 대상이 사실상 없는 경우.\n- 프로파일러 오버헤드 자체: cProfile 아래에서는 호출이 잦은 작은 함수가 실제보다 무겁게 보인다. 결론은 샘플링이나 timeit으로 교차 확인한다.\n- 비교는 같은 파이썬 버전·빌드(free-threaded 여부)에서. 버전 간 비교는 pyperformance 같은 표준 벤치마크를 쓴다.\n\n## 6. 버전별 변화·최신 동향\n- 3.12: -X perf(perf map 트램펄린), cProfile이 sys.monitoring(PEP 669) 위에서 동작.\n- 3.13: -X perf_jit(PYTHON_PERF_JIT_SUPPORT), 프레임 포인터 없는 빌드에서 DWARF 언와인드 정보 생성.\n- 3.14: -X importtime=2(이미 로드된 모듈 임포트도 추적).\n- 3.15: PEP 799 profiling 패키지(tracing·sampling), profile 모듈 폐기 예정(3.17 제거), PEP 831 프레임 포인터 기본 활성. 프레임 포인터 없이 빌드된 네이티브 확장 하나가 전체 스택 언와인드를 깨뜨릴 수 있다는 점도 문서에 명시됐다.\n\n> 기술사 포인트: \"측정 → 가설 → 변경 → 재측정\" 루프를 먼저 쓰고, 결정적 vs 샘플링의 원리 차이(이벤트 훅 vs 주기적 스택 샘플)와 오버헤드·정확도 트레이드오프를 표로 대비한 뒤, 운영 환경에는 attach형 샘플링을 고르는 판단 근거를 제시하라.",
 "sum": "성능 작업은 측정이 먼저다. timeit은 반복·최솟값으로 마이크로벤치마크를, cProfile(3.15 profiling.tracing)은 이벤트 훅으로 정확한 호출 횟수를, 샘플링 프로파일러(3.15 Tachyon, py-spy, perf)는 낮은 오버헤드로 운영 중인 프로세스의 핫스팟을, tracemalloc은 할당 위치별 메모리 증가를 보여 준다. 3.12 perf 지원, 3.15 프레임 포인터 기본 활성으로 시스템 도구와의 연계가 쉬워졌다.",
 "essay": {
  "q": "파이썬 애플리케이션의 성능 분석에 대하여 가. 측정 우선 원칙과 암달의 법칙 나. 결정적 프로파일러와 통계적 샘플링 프로파일러의 동작 원리·장단점 비교 다. Python 3.12~3.15의 프로파일링 관련 변화(perf 지원, PEP 799, PEP 831)와 운영 환경 적용 방안",
  "intro": "추측에 의한 최적화는 효과가 없거나 코드만 복잡하게 하므로, 측정으로 병목을 특정하는 것이 성능 공학의 출발점이다.",
  "body": [
   "측정 루프(목표 수치화 → 프로파일 → 변경 → 재측정)와 암달의 법칙에 따른 우선순위",
   "결정적 프로파일러(cProfile, sys.monitoring 이벤트 훅, 정확한 호출 횟수, 큰 오버헤드) vs 샘플링(Tachyon·py-spy, 주기적 스택 샘플, attach, 낮은 오버헤드)",
   "timeit 사용법(perf_counter, repeat·최솟값, 워밍업)과 tracemalloc 메모리 분석",
   "3.12 -X perf, 3.13 -X perf_jit, 3.15 PEP 799 profiling 패키지·PEP 831 프레임 포인터, 운영 적용(플레임그래프, 지속 프로파일링)"
  ],
  "concl": "개발 단계는 결정적 프로파일러로 구조를, 운영 단계는 attach형 샘플링으로 실부하 핫스팟을 보는 이원 체계를 갖추고, 모든 최적화는 재측정으로 검증해야 한다.",
  "kw": [
   "암달의 법칙",
   "timeit",
   "cProfile",
   "결정적 프로파일러",
   "샘플링 프로파일러",
   "Tachyon",
   "tracemalloc",
   "플레임그래프",
   "프레임 포인터"
  ]
 },
 "rel": [
  "rt-perf",
  "rt-specializing",
  "rt-memory"
 ]
},
{
 "id": "rt-perf",
 "s": "rt",
 "area": "성능",
 "title": "성능 최적화 기법",
 "kw": [
  "알고리즘 우선",
  "자료구조 선택",
  "속성·전역 조회 비용",
  "내장 함수·C 구현",
  "str.join",
  "__slots__",
  "lru_cache",
  "배치 I/O"
 ],
 "cues": [
  [
   "파이썬 최적화에서 가장 먼저 검토할 것과 그 이유는?",
   "알고리즘과 자료구조다. list의 in은 O(n), set·dict는 평균 O(1)이라 n이 커지면 상수배 튜닝으로는 따라잡을 수 없는 차이가 난다(이 컨테이너 실측으로 2만 개 리스트 탐색 대비 set이 수천 배 빠름). 미세 최적화는 그 다음이며, 항상 프로파일로 핫스팟을 확인한 뒤 한다."
  ],
  [
   "내장 함수·표준 라이브러리 C 구현을 쓰면 빨라지는 원리는?",
   "파이썬 코드는 바이트코드 명령마다 디스패치·참조 카운트·타입 확인 비용을 낸다. sum, sorted, map, str.join, collections, itertools 같은 C 구현은 루프 전체가 C에서 돌아 명령당 오버헤드가 사라진다. 그래서 \"루프를 C로 밀어 넣는 것\"이 파이썬 최적화의 기본 전략이다."
  ],
  [
   "지역 변수 별칭(append = out.append) 같은 전통적 미세 최적화가 3.11+에서 효과가 줄어든 이유는?",
   "LOAD_FAST는 배열 인덱싱이고 LOAD_GLOBAL은 dict 조회라는 차이는 여전하지만, 3.11 적응형 특수화 인터프리터(PEP 659)가 LOAD_GLOBAL_MODULE, LOAD_ATTR_METHOD 계열로 특수화하고 캐시에 버전 태그를 둬 조회 비용을 크게 줄였다. 이 컨테이너 3.13 실측에서 별칭 효과는 수 % 수준이었고, 컴프리헨션 전환이 더 컸다."
  ],
  [
   "문자열을 반복해서 += 로 이어 붙이는 대신 str.join을 쓰라는 이유는?",
   "str은 불변이라 원칙적으로 += 마다 새 문자열을 만들고 복사해 전체 O(n²)이 된다. CPython은 참조가 하나뿐일 때 제자리 확장하는 최적화를 하지만 구현 세부(언어 사양 아님)라 다른 구현이나 참조가 더 있으면 깨진다. join은 전체 길이를 먼저 계산해 한 번만 할당한다."
  ],
  [
   "__slots__의 효과와 제약은?",
   "인스턴스별 __dict__ 대신 고정 슬롯(디스크립터)을 둬 메모리를 줄이고 속성 접근을 약간 빠르게 한다(이 컨테이너 3.13 실측 128 → 88 바이트/개). 제약: 선언되지 않은 속성 추가 불가, 다중 상속 시 슬롯 충돌, 약한 참조가 필요하면 __weakref__를 넣어야 한다. 3.12+ 일반 인스턴스도 인라인 값으로 메모리가 줄어 격차가 예전보다 작다."
  ],
  [
   "lru_cache 적용 시 주의할 점은?",
   "① 인자가 해시 가능해야 한다. ② 순수 함수(같은 입력 → 같은 출력, 부수효과 없음)에만 쓴다. ③ maxsize=None(=@cache)은 무한 증가하므로 메모리 상한을 정한다. ④ 메서드에 걸면 self가 키에 들어가 인스턴스가 해제되지 않는다(cached_property 등 고려). ⑤ cache_info()로 적중률을 확인한다."
  ]
 ],
 "notes": "## 1. 개념: 최적화의 우선순위\n- Knuth: \"섣부른 최적화는 모든 악의 근원\" — 원문은 97%의 작은 효율은 잊되 결정적인 3%는 놓치지 말라는 뜻이다. 측정으로 3%를 찾는 것이 먼저다(rt-profiling).\n- 효과가 큰 순서: ① 알고리즘·자료구조 ② I/O 패턴(배치·버퍼링·동시성) ③ 루프를 C로 밀어 넣기(내장 함수·NumPy) ④ 미세 최적화(조회 비용) ⑤ 네이티브 확장·다른 런타임.\n\n## 2. 동작 원리: 파이썬 코드가 느린 이유\n- 바이트코드 명령마다 디스패치, 참조 카운트 증감, 동적 타입 확인, 박싱된 객체(int도 힙 객체)가 붙는다. C 루프는 이 비용이 없다.\n- 3.11 적응형 특수화(PEP 659)는 자주 실행되는 명령을 타입별 특수 명령으로 바꿔 이 비용 일부를 없앴다. 그래서 예전 \"미세 최적화 요령\"의 이득이 줄었다.\n\n| 기법 | 원리 | 효과 크기 | 비용·위험 |\n|---|---|---|---|\n| list → set/dict 조회 | O(n) → 평균 O(1) | 매우 큼(n에 비례) | 메모리 증가, 해시 가능 키 |\n| 내장 함수·컴프리헨션 | 루프를 C 또는 특화 바이트코드로 | 큼 | 거의 없음 |\n| str.join | 한 번만 할당 | O(n²) → O(n) | 없음 |\n| 제너레이터 | 지연 평가로 피크 메모리 절감 | 메모리에 큼 | 1회 소진 |\n| __slots__ | __dict__ 제거 | 객체 수백만 개일 때 | 유연성 상실 |\n| lru_cache | 중복 계산 제거 | 문제에 따라 지수→선형 | 메모리, 순수성 요구 |\n| 지역 변수 별칭 | LOAD_GLOBAL/ATTR 회피 | 3.11+ 작음 | 가독성 저하 |\n\n~~~python\nimport timeit\n\nn = 20_000\nas_list = list(range(n))\nas_set = set(as_list)\nprobe = list(range(n - 200, n))      # 끝쪽 값 → 리스트는 거의 전부 훑는다\n\nt_list = min(timeit.repeat(lambda: [p in as_list for p in probe], number=5, repeat=3))\nt_set = min(timeit.repeat(lambda: [p in as_set for p in probe], number=5, repeat=3))\nprint(f'예: list {t_list*1000:.1f}ms, set {t_set*1000:.3f}ms')   # 예: list 75.5ms, set 0.021ms\nassert t_list > 50 * t_set\nprint('자료구조 교체 효과가 50배 이상:', t_list > 50 * t_set)     # → 자료구조 교체 효과가 50배 이상: True\n~~~\n\n## 3. 조회 비용과 특수화 — 실측으로 확인하기\n~~~python\nimport dis, math, timeit\n\ndef global_lookup(xs):\n    out = []\n    for x in xs:\n        out.append(math.sqrt(x))      # 전역 math → 속성 sqrt → 속성 append\n    return out\n\ndef local_alias(xs, sqrt=math.sqrt):\n    out = []\n    append = out.append              # 바운드 메서드를 지역 변수로 고정\n    for x in xs:\n        append(sqrt(x))\n    return out\n\ndef comprehension(xs):\n    sqrt = math.sqrt\n    return [sqrt(x) for x in xs]\n\nops = lambda f: {i.opname for i in dis.get_instructions(f)}\nprint('LOAD_GLOBAL' in ops(global_lookup), 'LOAD_GLOBAL' in ops(local_alias))  # → True False\nxs = list(range(200_000))\nassert global_lookup(xs) == local_alias(xs) == comprehension(xs)\nfor f in (global_lookup, local_alias, comprehension):\n    t = min(timeit.repeat(lambda: f(xs), number=5, repeat=3))\n    print(f'예: {f.__name__:14} {t*1000:6.1f}ms')   # 예: 36.4 / 35.5 / 27.6ms (3.13)\n~~~\n- 이 컨테이너(3.13)에서 별칭은 수 % 차이에 그쳤고, 컴프리헨션(전용 LIST_APPEND 명령, 3.12 PEP 709 인라인)이 더 효과적이었다. 결론: 요령을 외우지 말고 대상 버전에서 잰다.\n\n## 4. 메모리와 캐싱\n~~~python\nimport tracemalloc\nfrom functools import lru_cache\n\nclass Plain:\n    def __init__(self, x, y): self.x, self.y = x, y\n\nclass Slotted:\n    __slots__ = ('x', 'y')\n    def __init__(self, x, y): self.x, self.y = x, y\n\ndef per_obj(cls, n=100_000):\n    tracemalloc.start()\n    objs = [cls(i, i) for i in range(n)]\n    cur, _ = tracemalloc.get_traced_memory()\n    tracemalloc.stop()\n    return cur / n\n\np, s = per_obj(Plain), per_obj(Slotted)\nprint(f'예: Plain {p:.0f} B/개, Slotted {s:.0f} B/개')   # 예: Plain 128 B/개, Slotted 88 B/개\nassert s < p\n\n@lru_cache(maxsize=None)              # 3.9+ @cache와 같다\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\nprint(fib(80))                        # → 23416728348467685 (캐시 없으면 사실상 끝나지 않음)\nprint(fib.cache_info())               # → CacheInfo(hits=78, misses=81, maxsize=None, currsize=81)\n~~~\n\n## 5. 설계 판단과 함정\n- I/O 바운드면 CPU 미세 최적화는 무의미하다: 쿼리 N+1 제거, 배치 INSERT, 버퍼 크기, 연결 재사용, 비동기·스레드가 먼저다.\n- 제너레이터 파이프라인은 메모리를 줄이지만 같은 데이터를 여러 번 순회해야 하면 리스트로 구체화하는 편이 빠르다.\n- 캐시는 무효화 정책이 설계의 절반이다. 메서드에 lru_cache를 걸면 self가 키로 잡혀 인스턴스가 해제되지 않는다.\n- 최적화 코드에는 근거(측정치·조건)를 주석으로 남기고, 회귀를 막는 벤치마크를 CI에 둔다.\n\n## 6. 버전별 변화·최신 동향\n- 3.11: Faster CPython 첫 성과(공식 문서 기준 3.10 대비 평균 1.25배, 벤치마크별 10~60%), 적응형 특수화(PEP 659), 제로 비용 예외.\n- 3.12: 컴프리헨션 인라인(PEP 709). 3.13: 실험적 JIT(기본 꺼짐), free-threaded 빌드 실험. 3.14: 꼬리 호출 인터프리터(opt-in), free-threaded 공식 지원(PEP 779).\n- 3.15: JIT 대폭 개선(실험적), PEP 810 지연 임포트로 시작 시간 단축 수단이 언어 차원에 생겼다.\n\n> 기술사 포인트: 최적화 답안은 \"측정 → 알고리즘·자료구조 → I/O → C로 밀어 넣기 → 미세 최적화 → 네이티브\" 계층 순서를 먼저 제시하고, 3.11 특수화 이후 미세 최적화 효과가 줄었다는 점을 실측 근거와 함께 밝히면 깊이가 드러난다.",
 "sum": "최적화는 측정으로 찾은 핫스팟에 대해 알고리즘·자료구조, I/O 패턴, 내장 함수·C 구현 활용 순으로 효과가 크다. 지역 변수 별칭 같은 미세 최적화는 3.11 적응형 특수화 이후 이득이 작아졌으므로 대상 버전에서 실측해 판단한다. __slots__·제너레이터는 메모리를, lru_cache는 중복 계산을 줄이지만 각각 유연성·메모리·순수성이라는 비용이 있다.",
 "essay": {
  "q": "파이썬 프로그램의 성능 최적화에 대하여 가. 최적화 우선순위 계층과 Knuth 격언의 올바른 해석 나. 파이썬 코드가 C 구현보다 느린 원인과 \"루프를 C로 밀어 넣는\" 기법들 다. 메모리 최적화(__slots__, 제너레이터)와 캐싱(lru_cache)의 효과·비용 및 3.11 이후 특수화 인터프리터가 미세 최적화에 준 영향",
  "intro": "파이썬 최적화의 핵심은 인터프리터 오버헤드를 이해하고, 측정으로 찾은 병목에 효과가 큰 기법부터 적용하는 것이다.",
  "body": [
   "우선순위: 측정 → 알고리즘·자료구조(O(n)→O(1)) → I/O 배치 → 내장 함수·NumPy → 미세 최적화 → 네이티브 확장, Knuth 97%/3% 해석",
   "느린 원인: 바이트코드 디스패치, 참조 카운트, 동적 타입 확인, 박싱 / 대책: sum·sorted·join·컴프리헨션·itertools",
   "__slots__(__dict__ 제거, 제약), 제너레이터(피크 메모리), lru_cache(해시 가능·순수 함수·maxsize·self 누수)",
   "3.11 PEP 659 특수화·인라인 캐시로 LOAD_GLOBAL·LOAD_ATTR 비용 감소 → 지역 별칭 효과 축소, 3.12 PEP 709 컴프리헨션 인라인"
  ],
  "concl": "최적화 요령을 암기하기보다 대상 버전에서 재고, 가독성을 해치는 미세 최적화는 측정 근거가 있을 때만 남기는 것이 바람직하다.",
  "kw": [
   "알고리즘",
   "자료구조",
   "str.join",
   "__slots__",
   "lru_cache",
   "제너레이터",
   "특수화",
   "측정",
   "Knuth"
  ]
 },
 "rel": [
  "rt-profiling",
  "rt-algorithms",
  "rt-specializing"
 ]
},
{
 "id": "rt-algorithms",
 "s": "rt",
 "area": "성능",
 "title": "파이썬 자료구조·알고리즘 도구",
 "kw": [
  "heapq",
  "bisect",
  "deque",
  "Timsort·Powersort",
  "안정 정렬·key",
  "array·struct",
  "재귀 한도",
  "복잡도 표"
 ],
 "cues": [
  [
   "heapq로 우선순위 큐를 만들 때 (우선순위, 순번, 항목) 튜플을 쓰는 이유는?",
   "heapq는 원소끼리 < 비교만 한다. 우선순위가 같으면 튜플 비교가 다음 원소로 넘어가는데, 항목이 dict처럼 비교 불가능하면 TypeError가 나고, 비교 가능해도 삽입 순서(FIFO)가 보장되지 않는다. itertools.count()로 만든 단조 증가 순번을 두 번째에 넣으면 동률을 깨고 안정성을 얻는다."
  ],
  [
   "heapq의 핵심 연산 복잡도와 nlargest를 언제 쓰는가?",
   "heappush·heappop O(log n), heapify O(n), 최솟값 조회 heap[0] O(1). nlargest/nsmallest(k)는 크기 k 힙으로 O(n log k)라 k가 작을 때 유리하고, k=1이면 max/min, k가 n에 가까우면 sorted(...)[:k]가 낫다(문서 권장). 3.14부터 heapify_max, heappush_max, heappop_max 등 최대 힙 함수가 공개됐다."
  ],
  [
   "bisect.insort가 O(log n)이 아닌 이유는?",
   "삽입 위치 탐색은 이진 탐색으로 O(log n)이지만, list는 동적 배열이라 그 위치 뒤 원소를 한 칸씩 옮기는 O(n) 이동이 필요하다. 삽입이 잦은 정렬 컬렉션이 필요하면 힙(최솟값만 필요할 때), 트리 기반 서드파티(sortedcontainers) 등을 검토한다. bisect의 key 인자는 3.10에 추가됐다."
  ],
  [
   "파이썬 정렬(Timsort)의 특징과 3.11 변화는?",
   "① 실제 데이터에 흔한 정렬된 구간(run)을 찾아 병합하는 적응형 병합+삽입 정렬, 최악 O(n log n), 이미 정렬되면 O(n). ② 안정 정렬이라 같은 키의 원래 순서를 유지 → 보조 키부터 여러 번 정렬해 다중 키 정렬 가능. ③ 3.11에서 run 병합 순서 정책을 Munro·Wild의 Powersort로 교체(bpo-34561)해 병합 비용을 거의 최적으로 했다."
  ],
  [
   "collections.deque가 list보다 큐로 적합한 이유와 내부 구조는?",
   "list.pop(0)·insert(0, x)는 뒤 원소를 모두 옮겨 O(n)이다. deque는 고정 크기 블록의 이중 연결 리스트라 양끝 append/pop이 O(1)이고, maxlen을 주면 링 버퍼처럼 오래된 원소가 자동으로 밀려난다. 대신 중간 인덱스 접근은 O(n)이다."
  ],
  [
   "파이썬에서 깊은 재귀가 위험한 이유와 대책은?",
   "꼬리 재귀 최적화가 없고 기본 재귀 한도(sys.getrecursionlimit() 기본 1000)를 넘으면 RecursionError가 난다. setrecursionlimit으로 올릴 수 있지만 C 스택 한계에 걸리면 프로세스가 죽을 수 있다. 대책: 명시적 스택·큐로 반복 변환(DFS·BFS), 바텀업 DP, 메모이제이션 깊이 제한."
  ]
 ],
 "notes": "## 1. 개념: 표준 라이브러리가 주는 자료구조\n- 파이썬은 내장 list·dict·set에 더해 heapq(이진 힙), bisect(정렬된 리스트의 이진 탐색), collections.deque(양끝 큐), array(같은 C 타입의 압축 배열), struct(바이트 직렬화)를 제공한다. 균형 트리·그래프는 내장되어 있지 않아 관용구로 구현한다.\n- 핵심 판단: \"어떤 연산이 가장 자주 일어나는가\"로 자료구조를 고른다.\n\n## 2. 연산별 복잡도 (CPython 평균 기준)\n| 자료구조 | 핵심 연산 | 복잡도 | 비고 |\n|---|---|---|---|\n| list | append·pop() / pop(0)·insert(0) / in | O(1)* / O(n) / O(n) | *분할상환, 동적 배열 |\n| deque | 양끝 append·pop / 중간 인덱스 | O(1) / O(n) | 블록 연결 리스트, maxlen |\n| heapq(list) | push·pop / heapify / 최솟값 | O(log n) / O(n) / O(1) | 최소 힙, 3.14 최대 힙 함수 |\n| bisect | 탐색 / insort | O(log n) / O(n) | 이동 비용 때문 |\n| dict·set | 조회·삽입·삭제 | O(1) 평균, O(n) 최악 | 해시 테이블 |\n| sorted·list.sort | 정렬 | O(n log n), 정렬됨 O(n) | Timsort, 안정 |\n\n## 3. heapq: 우선순위 큐와 top-k\n- 힙 불변식: heap[k] <= heap[2k+1], heap[2k+2]. 배열 인덱스로 트리를 표현하므로 포인터가 없다.\n\n~~~python\nimport heapq, itertools\n\nh = [5, 1, 8, 3, 2]\nheapq.heapify(h)                                     # O(n)\nprint(h[0], [heapq.heappop(h) for _ in range(5)])    # → 1 [1, 2, 3, 5, 8]\n\npq, counter = [], itertools.count()\ndef push(prio, task):\n    heapq.heappush(pq, (prio, next(counter), task))  # 순번이 동률을 깬다\npush(2, {'job': 'b'}); push(1, {'job': 'a'}); push(2, {'job': 'c'})\nprint([heapq.heappop(pq)[2]['job'] for _ in range(3)])   # → ['a', 'b', 'c']\n\nscores = {'kim': 88, 'lee': 95, 'park': 70, 'choi': 91}\nprint(heapq.nlargest(2, scores, key=scores.get))     # → ['lee', 'choi']\nprint(list(heapq.merge([1, 4, 9], [2, 3, 10], [5]))) # → [1, 2, 3, 4, 5, 9, 10] (지연 k-way 병합)\ntry:\n    heapq.heappush(pq, (1, {'x': 1})); heapq.heappush(pq, (1, {'y': 2}))  # 순번 없이 동률\nexcept TypeError as e:\n    print('TypeError:', e)   # → TypeError: '<' not supported between instances of 'dict' and 'dict'\n~~~\n\n## 4. bisect와 안정 정렬\n~~~python\nimport bisect\nfrom operator import itemgetter\n\nbreaks, grades = [60, 70, 80, 90], 'FDCBA'\nprint([grades[bisect.bisect_right(breaks, s)] for s in (33, 60, 89, 90, 100)])  # → ['F', 'D', 'B', 'A', 'A']\n\nxs = [10, 20, 30]\nbisect.insort(xs, 25)\nprint(xs)                                                 # → [10, 20, 25, 30]\nrows = [(1, 'a'), (5, 'b'), (9, 'c')]\nprint(bisect.bisect_left(rows, 5, key=itemgetter(0)))    # → 1 (key 인자는 3.10+)\n\npeople = [('kim', 30), ('lee', 25), ('park', 30), ('choi', 25)]\ns = sorted(people, key=itemgetter(0))                    # 보조 키(이름) 먼저\ns = sorted(s, key=itemgetter(1), reverse=True)           # 주 키(나이 내림차순), 동률은 순서 유지\nprint(s)   # → [('kim', 30), ('park', 30), ('choi', 25), ('lee', 25)]\nprint(s == sorted(people, key=lambda p: (-p[1], p[0])))  # → True\n~~~\n- key 함수는 원소당 한 번만 호출된다(장식-정렬-복원, DSU). 옛 cmp 함수는 functools.cmp_to_key로 변환한다.\n- sorted는 새 리스트를 반환(모든 이터러블), list.sort는 제자리 정렬 후 None 반환(메모리 절약).\n\n## 5. deque·그래프·재귀\n~~~python\nimport sys\nfrom collections import deque\n\ndef window_max(xs, k):                 # 단조 덱: 전체 O(n)\n    dq, out = deque(), []\n    for i, x in enumerate(xs):\n        while dq and xs[dq[-1]] <= x:\n            dq.pop()\n        dq.append(i)\n        if dq[0] <= i - k:\n            dq.popleft()               # list.pop(0)이었다면 O(n)\n        if i >= k - 1:\n            out.append(xs[dq[0]])\n    return out\nprint(window_max([1, 3, -1, -3, 5, 3, 6, 7], 3))   # → [3, 3, 5, 5, 6, 7]\n\ngraph = {'A': ['B', 'C'], 'B': ['D'], 'C': ['D', 'E'], 'D': ['F'], 'E': ['F'], 'F': []}\ndist, q = {'A': 0}, deque(['A'])       # BFS: 인접 리스트(dict of list) + deque\nwhile q:\n    u = q.popleft()\n    for v in graph[u]:\n        if v not in dist:\n            dist[v] = dist[u] + 1; q.append(v)\nprint(dist)   # → {'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 2, 'F': 3}\n\ndef depth(n):\n    return 0 if n == 0 else 1 + depth(n - 1)\nprint(sys.getrecursionlimit())         # → 1000\ntry:\n    depth(10_000)\nexcept RecursionError as e:\n    print('RecursionError:', e)        # → RecursionError: maximum recursion depth exceeded\n~~~\n\n~~~python\n# Python 3.14\nimport heapq\n\nh = [3, 9, 1, 7]\nheapq.heapify_max(h); heapq.heappush_max(h, 8)        # 3.14 공개 최대 힙 API\nprint([heapq.heappop_max(h) for _ in range(len(h))])  # → [9, 8, 7, 3, 1]\n\ndef dijkstra(g, src):                  # 지연 삭제: 낡은 항목은 꺼낼 때 버린다\n    dist, pq = {src: 0}, [(0, src)]\n    while pq:\n        d, u = heapq.heappop(pq)\n        if d > dist.get(u, float('inf')):\n            continue\n        for v, w in g[u]:\n            if (nd := d + w) < dist.get(v, float('inf')):\n                dist[v] = nd; heapq.heappush(pq, (nd, v))\n    return dist\ng = {'S': [('A', 4), ('B', 1)], 'B': [('A', 2), ('C', 5)], 'A': [('C', 1)], 'C': []}\nprint(dijkstra(g, 'S'))                # → {'S': 0, 'A': 3, 'B': 1, 'C': 4}\n~~~\n\n## 6. 설계 판단과 버전별 변화\n- array('d')·struct는 원소를 C 값으로 압축 저장해 list(포인터 + 박싱 객체) 대비 메모리가 수 배 작다. 수치 연산까지 필요하면 NumPy(rt-numpy).\n- DP는 lru_cache 탑다운이 쓰기 쉽지만 재귀 깊이에 묶인다. 깊은 문제는 바텀업 테이블로 바꾼다.\n- 3.10 bisect key 인자, 3.11 정렬 병합 정책 Powersort(bpo-34561), 3.14 heapq 최대 힙 공개 함수(heapify_max 등). 재귀 한도와 C 스택 보호 방식은 3.12~3.14에서 계속 바뀌어 왔으므로 한도를 크게 올리는 코드는 대상 버전에서 시험해야 한다.\n\n> 기술사 포인트: 자료구조 선택 문제는 \"지배적 연산 → 복잡도 표 → 표준 라이브러리 도구 → 함정(insort의 O(n), heapq 동률 비교, 재귀 한도)\" 순서로 답하고, Timsort의 안정성·적응성을 실무 근거(다중 키 정렬, 부분 정렬 데이터)와 연결하라.",
 "sum": "heapq는 배열 기반 최소 힙(push·pop O(log n), heapify O(n))으로 우선순위 큐·top-k·k-way 병합에, bisect는 정렬된 리스트의 O(log n) 탐색에(삽입은 이동 때문에 O(n)), deque는 O(1) 양끝 연산으로 큐·BFS·슬라이딩 윈도에 쓴다. 정렬은 안정·적응형 Timsort(3.11 Powersort 병합 정책)이고, 깊은 재귀는 한도 때문에 반복으로 바꾼다.",
 "essay": {
  "q": "파이썬 표준 라이브러리의 자료구조·알고리즘 도구에 대하여 가. heapq·bisect·deque의 내부 구조와 연산별 시간 복잡도 나. Timsort의 동작 원리(run, 안정성, 3.11 Powersort 병합 정책)와 key 함수 기반 정렬 설계 다. 그래프 탐색·동적 계획법 구현 시 재귀 한도 문제와 설계 대안",
  "intro": "알고리즘 성능은 지배적 연산에 맞는 자료구조 선택에서 결정되며, 파이썬은 이를 표준 라이브러리 C 구현으로 제공한다.",
  "body": [
   "heapq(배열 기반 이진 힙, 힙 불변식, push/pop O(log n), heapify O(n), 순번 튜플, 3.14 최대 힙 함수)",
   "bisect(이진 탐색 O(log n), insort의 O(n) 이동, 3.10 key 인자), deque(블록 연결 리스트, 양끝 O(1), maxlen)",
   "Timsort(run 탐지·병합, 최악 O(n log n)·정렬 시 O(n), 안정 정렬, 다중 키 정렬, 3.11 Powersort)",
   "재귀 한도(기본 1000, 꼬리 재귀 최적화 없음) → 명시적 스택 DFS·deque BFS·바텀업 DP, 다익스트라 지연 삭제"
  ],
  "concl": "자료구조 선택을 복잡도 표로 근거화하고, 재귀 대신 반복·명시적 스택을 기본으로 삼는 것이 파이썬다운 알고리즘 구현이다.",
  "kw": [
   "heapq",
   "bisect",
   "deque",
   "Timsort",
   "안정 정렬",
   "Powersort",
   "key 함수",
   "재귀 한도",
   "시간 복잡도"
  ]
 },
 "rel": [
  "lc-collections",
  "rt-perf",
  "lc-functional"
 ]
},
{
 "id": "rt-native",
 "s": "rt",
 "area": "성능",
 "title": "C 확장과 네이티브 연동",
 "kw": [
  "C API 확장 모듈",
  "제한 API·안정 ABI(abi3)",
  "abi3t(3.15)",
  "ctypes·cffi",
  "Cython",
  "pybind11·nanobind",
  "PyO3",
  "버퍼 프로토콜·GIL 해제"
 ],
 "cues": [
  [
   "C 확장 모듈을 쓰는 세 가지 목적과 대표 사례는?",
   "① 성능: 핫 루프를 네이티브 코드로(NumPy는 C, orjson은 Rust). ② 기존 C/C++/Rust 라이브러리 바인딩(OpenSSL, SQLite, cryptography의 Rust 코드). ③ 시스템 자원 직접 접근(하드웨어, OS API). 단, 파이썬↔네이티브 경계 왕복 비용이 있으므로 작은 함수를 자주 부르는 구조보다 큰 작업을 한 번에 넘기는 구조여야 이득이 난다."
  ],
  [
   "제한 API(Limited API)와 안정 ABI(abi3)의 관계와 이점은?",
   "PEP 384(3.2)로 도입. Py_LIMITED_API를 정의하면 내부 구조체에 의존하지 않는 함수 부분집합만 쓰도록 제한되고, 그렇게 빌드한 바이너리는 안정 ABI를 따라 이후 모든 3.x에서 재컴파일 없이 동작한다(휠 태그 abi3). 버전마다 휠을 따로 빌드할 필요가 줄지만 일부 성능·기능을 포기한다."
  ],
  [
   "3.15의 abi3t는 무엇이며 왜 필요한가?",
   "PEP 803·820·793에 따른 free-threaded 빌드용 안정 ABI다. 기존 abi3는 PyObject 구조체 레이아웃(참조 카운트 필드)에 의존해 free-threaded 빌드와 호환되지 않았다. abi3t를 쓰려면 PEP 697 API(음수 basicsize, PyObject_GetTypeData)로 인스턴스 구조를 바꾸고, PyInit_ 대신 PyModExport_* 내보내기 훅(PEP 793)과 PySlot(PEP 820)을 써야 한다. 이전이 어려우면 abi3와 cp315t를 따로 빌드한다."
  ],
  [
   "ctypes와 cffi의 차이와 선택 기준은?",
   "ctypes는 표준 라이브러리로 컴파일러 없이 공유 라이브러리를 열지만, argtypes·restype을 파이썬 객체로 일일이 선언해야 하고 틀리면 크래시가 난다. cffi(서드파티)는 C 선언문을 그대로 붙여 넣고, ABI 모드(dlopen)와 컴파일러로 검증하는 API 모드를 제공해 대규모 바인딩·PyPy 친화성에 유리하다. 간단한 호출은 ctypes, 큰 라이브러리 바인딩은 cffi나 생성형 도구."
  ],
  [
   "Cython, pybind11/nanobind, PyO3는 각각 언제 고르는가?",
   "Cython: 파이썬에 가까운 문법에 타입 선언을 더해 C로 컴파일, 기존 파이썬 코드의 점진적 가속에 적합. pybind11/nanobind: C++ 라이브러리를 헤더 기반 템플릿으로 바인딩(nanobind는 더 작은 바이너리·빠른 컴파일을 지향). PyO3: Rust로 확장 작성, 메모리 안전성과 maturin 빌드, cryptography·pydantic-core·Polars 등이 사용."
  ],
  [
   "C 확장에서 GIL을 해제해야 하는 구간과 규칙은?",
   "Py_BEGIN_ALLOW_THREADS ~ Py_END_ALLOW_THREADS 사이에서는 파이썬 객체(참조 카운트 포함)를 절대 만지면 안 된다. 순수 C 계산·블로킹 I/O 구간을 이렇게 감싸면 다른 파이썬 스레드가 그동안 실행돼 멀티코어를 쓸 수 있다. 3.13+ free-threaded 빌드에서는 모듈이 Py_mod_gil 슬롯에 Py_MOD_GIL_NOT_USED를 선언하지 않으면 임포트 시 GIL이 다시 켜진다."
  ]
 ],
 "notes": "## 1. 개념: 왜 네이티브 코드인가\n- 파이썬은 \"접착 언어\"다. 무거운 계산은 C/C++/Rust/Fortran으로, 조합과 제어는 파이썬으로 나누는 구조가 NumPy·PyTorch·cryptography의 공통 설계다.\n- 네이티브 연동 방식은 두 축으로 나뉜다: ① 확장 모듈(파이썬이 import하는 공유 라이브러리, C API로 작성하거나 도구로 생성) ② 외부 함수 인터페이스(FFI: ctypes·cffi로 이미 있는 공유 라이브러리를 호출).\n\n## 2. 동작 원리: C API 확장 모듈의 구조\n- import fastmath는 fastmath.cpython-313-x86_64-linux-gnu.so 같은 파일을 찾아 PyInit_fastmath를 호출한다. 다단계 초기화(PEP 489)는 PyModuleDef와 슬롯 배열을 반환한다.\n- 규약: 모든 값은 PyObject 포인터, 참조 카운트를 직접 관리(새 참조·빌린 참조 구분), 오류는 예외 설정 후 NULL 반환.\n\n~~~python\nimport importlib.util, os, subprocess, sysconfig, tempfile, time\n\nC_SRC = r'''\n#define PY_SSIZE_T_CLEAN\n#include <Python.h>\nstatic PyObject *sumsq(PyObject *self, PyObject *arg) {\n    long long n = PyLong_AsLongLong(arg);\n    if (n == -1 && PyErr_Occurred()) return NULL;      /* 오류 전파 규약 */\n    unsigned long long s = 0;\n    Py_BEGIN_ALLOW_THREADS                              /* 객체를 안 만지는 구간: GIL 해제 */\n    for (long long i = 0; i < n; i++) s += (unsigned long long)(i * i);\n    Py_END_ALLOW_THREADS\n    return PyLong_FromUnsignedLongLong(s);              /* 새 참조 반환 */\n}\nstatic PyMethodDef methods[] = {{\"sumsq\", sumsq, METH_O, \"sum of i*i\"}, {NULL}};\nstatic PyModuleDef_Slot slots[] = {\n#ifdef Py_mod_gil\n    {Py_mod_gil, Py_MOD_GIL_NOT_USED},                  /* 3.13+: 자유 스레드에 안전 선언 */\n#endif\n    {0, NULL}};\nstatic struct PyModuleDef mod = {PyModuleDef_HEAD_INIT, \"fastmath\", NULL, 0, methods, slots};\nPyMODINIT_FUNC PyInit_fastmath(void) { return PyModuleDef_Init(&mod); }\n'''\nwith tempfile.TemporaryDirectory() as d:\n    src = os.path.join(d, 'fastmath.c')\n    ext = os.path.join(d, 'fastmath' + sysconfig.get_config_var('EXT_SUFFIX'))\n    open(src, 'w').write(C_SRC)\n    subprocess.run(['gcc', '-O2', '-shared', '-fPIC', '-I' + sysconfig.get_paths()['include'],\n                    src, '-o', ext], check=True, capture_output=True)\n    spec = importlib.util.spec_from_file_location('fastmath', ext)\n    fastmath = importlib.util.module_from_spec(spec)\n    spec.loader.exec_module(fastmath)\n\n    n = 3_000_000\n    t0 = time.perf_counter(); c = fastmath.sumsq(n); t1 = time.perf_counter()\n    p = sum(i * i for i in range(n)); t2 = time.perf_counter()\n    assert c == p and (t2 - t1) > 10 * (t1 - t0)\n    print(os.path.basename(ext).startswith('fastmath.cpython-313'))  # → True (버전별 ABI 태그)\n    print(f'예: C {1000*(t1-t0):.2f}ms, 파이썬 {1000*(t2-t1):.0f}ms')   # 예: C 1.01ms, 파이썬 98ms\n    try:\n        fastmath.sumsq('x')\n    except TypeError as e:\n        print('C에서 설정한 예외 전파:', type(e).__name__)   # → C에서 설정한 예외 전파: TypeError\n~~~\n\n## 3. ABI 호환성: 버전별 휠 vs abi3 vs abi3t\n| 방식 | 휠 태그 예 | 호환 범위 | 비용 |\n|---|---|---|---|\n| 전체 C API | cp313-cp313 | 해당 마이너 버전만 | 버전마다 빌드·배포 |\n| 제한 API·안정 ABI(PEP 384, 3.2) | cp310-abi3 | 지정 버전 이후 모든 3.x(GIL 빌드) | 내부 구조체 접근·일부 성능 포기 |\n| free-threaded 전용 | cp314-cp314t | 해당 free-threaded 빌드 | 스레드 안전성 검토 |\n| abi3t(PEP 803·820·793, 3.15) | abi3t | free-threaded 빌드용 안정 ABI | PEP 697 API·PyModExport_* 이전 필요 |\n\n- 3.15 abi3t 지원 빌드 도구: meson-python, scikit-build-core, Maturin(공식 What's New 기준). 도구 없이 빌드하면 Py_TARGET_ABI3T 매크로를 정의한다.\n\n## 4. FFI: ctypes·cffi와 버퍼 프로토콜\n~~~python\nimport ctypes, ctypes.util\n\nlibc = ctypes.CDLL(ctypes.util.find_library('c'))\nlibc.strlen.argtypes = [ctypes.c_char_p]       # 선언 안 하면 반환형 int로 가정 → 잘림 위험\nlibc.strlen.restype = ctypes.c_size_t\nprint(libc.strlen(b'hello, ffi'))              # → 10\n\nCMP = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_int))\narr = (ctypes.c_int * 6)(5, 2, 9, 1, 7, 3)\nlibc.qsort(arr, len(arr), ctypes.sizeof(ctypes.c_int), CMP(lambda a, b: a[0] - b[0]))\nprint(list(arr))                               # → [1, 2, 3, 5, 7, 9] (비교마다 C→파이썬 왕복)\n\nclass Pt(ctypes.Structure):                    # C 정렬(padding) 규칙을 따른다\n    _fields_ = [('tag', ctypes.c_char), ('x', ctypes.c_double)]\nprint(ctypes.sizeof(Pt), Pt.x.offset)          # → 16 8\n~~~\n\n- 버퍼 프로토콜(PEP 3118)은 객체가 내부 메모리(포인터·형식·shape·strides)를 복사 없이 노출하는 C 수준 계약이다. bytes·bytearray·array·memoryview·NumPy가 이를 통해 데이터를 공유한다.\n\n~~~python\nimport array, ctypes, struct\nfrom cffi import FFI\n\na = array.array('d', [1.0, 2.0, 3.0])\nm = memoryview(a)\nprint(m.format, m.itemsize, m.nbytes)            # → d 8 24\nc_arr = (ctypes.c_double * 3).from_buffer(a)     # 같은 메모리 위에 C 배열(복사 없음)\nc_arr[1] = 42.0\nprint(a.tolist())                                # → [1.0, 42.0, 3.0]\ntry:\n    a.append(4.0)                                # 내보낸 버퍼가 살아 있으면 크기 변경 불가\nexcept BufferError as e:\n    print('BufferError:', e)   # → BufferError: cannot resize an array that is exporting buffers\n\nffi = FFI()\nffi.cdef('size_t strlen(const char *s); int abs(int x);')   # C 선언 그대로\nC = ffi.dlopen(None)                             # ABI 모드: 컴파일러 없이 libc 사용\nprint(C.strlen(b'abc'), C.abs(-7), struct.calcsize('<Id'))  # → 3 7 12\n~~~\n\n## 5. 도구 선택 기준\n| 도구 | 언어 | 적합한 상황 | 주의 |\n|---|---|---|---|\n| 직접 C API | C | 최대 제어, 소규모 핵심 모듈 | 참조 카운트 실수 = 누수·크래시 |\n| ctypes | 파이썬 | 표준 라이브러리만, 간단한 호출 | 시그니처 오류 시 크래시, 호출 비용 큼 |\n| cffi | 파이썬+C 선언 | 큰 C 라이브러리 바인딩, PyPy | 서드파티 의존 |\n| Cython | 파이썬 확장 문법 | 기존 파이썬 코드 점진 가속 | 별도 빌드 단계 |\n| pybind11·nanobind | C++ | C++ 클래스·템플릿 바인딩 | 컴파일 시간 |\n| PyO3(+maturin) | Rust | 메모리 안전한 새 확장 | Rust 툴체인 |\n\n- 설계 판단: ① 경계 왕복을 최소화(배열 단위로 넘기기, 콜백 지양) ② 긴 C 구간에서 GIL 해제 ③ 배포 부담을 줄이려면 abi3(또는 3.15 abi3t) ④ 순수 파이썬 대체 경로(폴백)를 둘지 결정.\n\n## 6. 버전별 변화·최신 동향\n- 3.12: PEP 697(불투명 인스턴스 데이터, 음수 basicsize), PEP 684 인터프리터별 GIL을 위한 다단계 초기화 권장.\n- 3.13: free-threaded 실험 빌드와 Py_mod_gil 슬롯. 3.14: free-threaded 공식 지원(PEP 779), ctypes의 free-threaded 지원·memoryview_at() 추가.\n- 3.15: abi3t, PEP 782 PyBytesWriter, PEP 831 프레임 포인터 기본(프레임 포인터 없이 빌드된 확장 하나가 전체 스택 언와인드를 깨뜨릴 수 있음).\n\n> 기술사 포인트: 네이티브 연동 답안은 \"확장 모듈 vs FFI\" 분류 → C API 규약(참조 카운트·오류 전파·GIL 해제) → ABI 전략(버전별·abi3·abi3t) → 도구 선택표 순서로 쓰고, free-threading 시대의 Py_mod_gil·abi3t 이행 과제를 견해로 제시하라.",
 "sum": "네이티브 연동은 확장 모듈(C API 직접 작성, Cython, pybind11/nanobind, PyO3)과 FFI(ctypes, cffi)로 나뉜다. C API는 참조 카운트·NULL 반환 오류 전파·GIL 해제 구간 규약을 지켜야 하며, 배포는 버전별 휠, 안정 ABI(abi3), 3.15의 free-threaded용 abi3t 중에서 고른다. 성능 이득은 경계 왕복을 줄이고 큰 작업을 한 번에 넘길 때 나온다.",
 "essay": {
  "q": "파이썬과 네이티브 코드의 연동에 대하여 가. 확장 모듈과 FFI(ctypes·cffi)의 동작 원리 비교 나. C API 확장의 핵심 규약(참조 카운트, 오류 전파, GIL 해제)과 ABI 호환 전략(버전별 빌드, 제한 API·abi3, 3.15 abi3t) 다. Cython·pybind11·PyO3 등 도구 선택 기준과 free-threading 대응 과제",
  "intro": "파이썬의 생산성과 네이티브 코드의 성능을 결합하는 연동 계층은 과학계산·AI 생태계를 떠받치는 핵심 기반이다.",
  "body": [
   "확장 모듈(PyInit_·PEP 489 다단계 초기화, import 시 공유 라이브러리 로드) vs FFI(ctypes 시그니처 선언, cffi cdef·ABI/API 모드), 경계 왕복 비용",
   "C API 규약: PyObject*, 새/빌린 참조, 예외 설정 후 NULL, Py_BEGIN/END_ALLOW_THREADS, 버퍼 프로토콜(PEP 3118)로 무복사 공유",
   "ABI 전략: 버전별 cpXY 휠, PEP 384 제한 API·abi3, 3.15 PEP 803·820·793 abi3t(PEP 697, PyModExport_*)",
   "도구 선택표(C API, ctypes, cffi, Cython, pybind11/nanobind, PyO3/maturin)와 Py_mod_gil·스레드 안전성"
  ],
  "concl": "새 확장은 메모리 안전성과 배포 부담을 함께 고려해 PyO3나 nanobind 같은 생성형 도구와 안정 ABI를 우선 검토하고, free-threaded 호환을 처음부터 설계에 넣는 것이 바람직하다.",
  "kw": [
   "C API",
   "참조 카운트",
   "GIL 해제",
   "안정 ABI",
   "abi3",
   "abi3t",
   "ctypes",
   "cffi",
   "PyO3"
  ]
 },
 "rel": [
  "rt-gil",
  "rt-numpy",
  "rt-cpython"
 ]
},
{
 "id": "rt-numpy",
 "s": "rt",
 "area": "성능",
 "title": "NumPy 벡터화와 배열 연산",
 "kw": [
  "ndarray",
  "dtype·shape·strides",
  "C/F 순서",
  "벡터화",
  "브로드캐스팅",
  "뷰 vs 복사",
  "ufunc",
  "pandas·Polars"
 ],
 "cues": [
  [
   "ndarray의 메모리 구조를 구성하는 요소는?",
   "① 연속된 원시 데이터 버퍼(박싱 없는 C 값) ② dtype(원소 타입·바이트 크기) ③ shape(각 차원 길이) ④ strides(각 차원에서 다음 원소로 가려면 건너뛸 바이트 수) ⑤ 플래그(C_CONTIGUOUS, F_CONTIGUOUS, 쓰기 가능 등). 원소 (i, j)의 위치는 i*strides[0] + j*strides[1] 바이트 오프셋이다."
  ],
  [
   "NumPy 벡터화가 파이썬 루프보다 빠른 이유는?",
   "① 루프가 C에서 돌아 바이트코드 디스패치·동적 타입 확인이 없다. ② 원소가 박싱되지 않은 연속 메모리라 캐시 효율이 좋다. ③ 타입별로 컴파일된 ufunc 커널이 SIMD를 쓸 수 있다. ④ dot·matmul은 BLAS로 넘어간다. 이 컨테이너 실측에서 100만 원소 제곱합은 파이썬 제너레이터 대비 수백 배 빨랐다."
  ],
  [
   "브로드캐스팅 규칙을 설명하라.",
   "두 배열의 shape를 뒤쪽(오른쪽) 차원부터 맞춰 본다. 각 차원이 같거나 한쪽이 1이면 호환되고, 1인 쪽은 다른 쪽 길이만큼 늘어난 것처럼 취급된다(실제 복사 없이 stride 0). 차원 수가 적은 쪽은 앞에 1을 채운다. 하나라도 어긋나면 ValueError. 예: (3,1)+(4,) → (3,4)."
  ],
  [
   "어떤 연산이 뷰를 만들고 어떤 연산이 복사를 만드는가?",
   "뷰: 기본 슬라이싱(a[2:6], a[:, ::2]), 전치(.T), 연속 배열의 reshape, view(). 복사: 팬시 인덱싱(정수 배열), 불리언 마스크, 비연속 배열의 reshape·flatten, copy(). 뷰를 수정하면 원본이 바뀌므로 np.shares_memory나 .base로 확인하고, 의도적으로 분리하려면 copy()를 쓴다."
  ],
  [
   "np.vectorize로 파이썬 함수를 감싸면 빨라지는가?",
   "아니다. 문서도 성능용이 아닌 편의용이라고 밝힌다. 내부적으로 원소마다 파이썬 함수를 호출하므로 사실상 파이썬 루프다(이 컨테이너 실측에서 np.square ufunc보다 10배 이상 느림). 진짜 벡터화는 ufunc·배열 연산 조합으로 식을 다시 쓰거나, Numba·Cython 같은 컴파일 도구를 쓰는 것이다."
  ],
  [
   "NumPy와 pandas·Polars의 관계와 최근 변화는?",
   "NumPy는 동질 n차원 배열의 기반 계층이고, pandas는 그 위(또는 Arrow 위)에 라벨 인덱스·이질 열의 표 구조를 얹는다. pandas 3.0(2026.1.21)은 Copy-on-Write를 기본으로 하고 str 전용 문자열 dtype을 기본으로 바꿨다. Polars는 Rust·Apache Arrow 기반 열 지향 데이터프레임으로 지연(lazy) 쿼리 최적화와 멀티스레드 실행이 특징이다."
  ]
 ],
 "notes": "## 1. 개념: 동질 배열과 벡터화\n- 파이썬 list는 객체 포인터 배열이라 원소마다 박싱된 객체가 흩어져 있다. ndarray는 같은 dtype의 원시 값을 연속 버퍼에 담고, shape·strides로 그 버퍼를 n차원으로 \"해석\"한다.\n- 벡터화(vectorization): 원소 단위 파이썬 루프를 배열 단위 연산으로 바꿔 루프를 C로 밀어 넣는 것. NumPy는 rt-perf의 \"루프를 C로\" 원칙을 일반화한 도구다.\n\n## 2. 메모리 구조: dtype·shape·strides\n| 속성 | 의미 | 예(int32, 3×4, C 순서) |\n|---|---|---|\n| dtype | 원소 타입·크기 | int32, 4바이트 |\n| shape | 차원별 길이 | (3, 4) |\n| strides | 차원별 건너뛸 바이트 | (16, 4) |\n| C 순서 | 행 우선, 마지막 축이 연속 | C_CONTIGUOUS True |\n| F 순서 | 열 우선, 첫 축이 연속 | strides (4, 12) |\n\n~~~python\nimport numpy as np\n\na = np.arange(12, dtype=np.int32).reshape(3, 4)        # C 순서(행 우선)\nprint(a.dtype, a.shape, a.strides, a.flags['C_CONTIGUOUS'])   # → int32 (3, 4) (16, 4) True\n\nt = a.T                                                # 복사 없이 strides만 뒤바꾼 뷰\nprint(t.shape, t.strides, t.flags['C_CONTIGUOUS'], np.shares_memory(a, t))  # → (4, 3) (4, 16) False True\n\nf = np.asfortranarray(a)                               # 열 우선 복사본\nprint(f.strides, f.flags['F_CONTIGUOUS'])              # → (4, 12) True\ns = a[:, ::2]                                          # 열 건너뛰기도 뷰(stride만 2배)\nprint(s.strides, np.shares_memory(a, s))               # → (16, 8) True\n\ni, j = 2, 3                                            # 오프셋 = i*strides[0] + j*strides[1]\noff = i * a.strides[0] + j * a.strides[1]\nprint(off, a.view(np.uint8)[2, 12:16].view(np.int32)[0] == a[i, j])   # → 44 True\n~~~\n- 순회 방향이 메모리 순서와 맞아야 캐시 효율이 좋다. C 순서 배열은 마지막 축 방향 연산이 빠르다.\n\n## 3. 브로드캐스팅\n- 규칙: 뒤 차원부터 비교 → 같거나 1이면 호환 → 1인 축은 stride 0으로 \"가상 확장\". 메모리를 복사하지 않으므로 큰 임시 배열 없이 행·열 단위 연산을 표현한다.\n\n~~~python\nimport numpy as np\n\ncol = np.array([[0], [10], [20]])        # (3, 1)\nrow = np.array([1, 2, 3, 4])             # (4,) → (1, 4)로 본다\nprint((col + row).tolist())              # → [[1, 2, 3, 4], [11, 12, 13, 14], [21, 22, 23, 24]]\nprint(np.broadcast_to(row, (3, 4)).strides)   # → (0, 8)  행 방향 stride 0\n\nX = np.array([[1., 10.], [2., 20.], [3., 30.]])\nZ = (X - X.mean(axis=0)) / X.std(axis=0)     # (3,2)와 (2,): 열별 표준화\nprint(np.round(Z, 3).tolist())           # → [[-1.225, -1.225], [0.0, 0.0], [1.225, 1.225]]\ntry:\n    np.ones((3, 2)) + np.ones(3)         # 뒤 차원 2 vs 3 불일치\nexcept ValueError as e:\n    print('ValueError:', str(e).strip())  # → ValueError: operands could not be broadcast together with shapes (3,2) (3,)\n~~~\n\n## 4. 뷰 vs 복사, ufunc와 성능\n~~~python\nimport numpy as np\n\na = np.arange(10)\nv = a[2:6]; v[:] = -1                    # 기본 슬라이싱 → 뷰: 원본이 바뀐다\nprint(a)                                 # → [ 0  1 -1 -1 -1 -1  6  7  8  9]\nc = a[[0, 1, 2]]; m = a[a > 5]           # 팬시 인덱싱·불리언 마스크 → 복사\nprint(np.shares_memory(a, c), np.shares_memory(a, m))     # → False False\nprint(np.shares_memory(a, a.reshape(2, 5)))               # → True  (연속이면 뷰)\nprint(np.shares_memory(a, a.reshape(2, 5).T.reshape(10))) # → False (비연속 reshape는 복사)\n\nx = np.ones(5)\naddr = x.__array_interface__['data'][0]\nnp.multiply(x, 3, out=x); x += 1         # out=·제자리 연산: 임시 배열 할당을 줄인다\nprint(x, x.__array_interface__['data'][0] == addr)        # → [4. 4. 4. 4. 4.] True\n~~~\n\n~~~python\nimport math, timeit\nimport numpy as np\n\nn = 1_000_000\nxs, arr = list(range(n)), np.arange(n, dtype=np.float64)\npy = lambda: sum(x * x for x in xs)\nvec = lambda: float(np.dot(arr, arr))            # 루프가 C(BLAS)에서 돈다\nassert math.isclose(py(), vec(), rel_tol=1e-12)\nt_py = min(timeit.repeat(py, number=3, repeat=3)) / 3\nt_np = min(timeit.repeat(vec, number=3, repeat=3)) / 3\nprint(f'예: 파이썬 {t_py*1000:.1f}ms, NumPy {t_np*1000:.2f}ms')   # 예: 27.9ms vs 0.04ms (이 컨테이너)\nassert t_py > 10 * t_np\n\nslow = np.vectorize(lambda v: v * v)             # 편의 기능일 뿐, 내부는 파이썬 호출 반복\nt_vz = min(timeit.repeat(lambda: slow(arr[:100_000]), number=1, repeat=3))\nt_uf = min(timeit.repeat(lambda: np.square(arr[:100_000]), number=1, repeat=3))\nprint('vectorize가 ufunc보다 10배 이상 느림:', t_vz > 10 * t_uf)   # → vectorize가 ufunc보다 10배 이상 느림: True\n~~~\n- ufunc(universal function)는 원소별 연산을 dtype별 C 루프로 구현하고 브로드캐스팅·out=·reduce/accumulate를 공통 지원한다.\n\n## 5. 설계 판단과 함정\n- 정수 dtype은 고정 폭이라 오버플로가 조용히 감싼다(파이썬 int와 다름). 집계 전 dtype을 확인한다.\n- 작은 배열(수십 원소)은 NumPy 호출 오버헤드가 더 커서 순수 파이썬이 빠를 수 있다.\n- 뷰로 거대한 원본의 일부만 잡고 있으면 원본 전체가 해제되지 않는다 → 필요한 부분만 copy().\n- 행 단위 이질 데이터·라벨·결측 처리는 pandas/Polars, GPU·자동미분은 CuPy·PyTorch·JAX로 넘어간다.\n\n## 6. 버전별 변화·최신 동향\n- NumPy 2.0(2024.6): C ABI 변경, NEP 50 스칼라 타입 승격 규칙 변경, StringDType. 이 컨테이너는 NumPy 2.5.3.\n- pandas 3.0(2026.1.21): Copy-on-Write 기본, 기본 문자열 dtype을 str로. Polars는 Arrow 열 지향·지연 쿼리 최적화로 대용량 처리에서 대안으로 자리 잡았다.\n- free-threaded 파이썬(3.14 공식 지원)에 맞춘 NumPy·생태계의 스레드 안전성 작업이 진행 중이다(지원 범위는 버전별 릴리스 노트로 (확인 필요)).\n\n> 기술사 포인트: ndarray를 \"버퍼 + dtype + shape + strides\"로 정의하고, 벡터화가 빠른 이유(C 루프, 무박싱 연속 메모리, SIMD·BLAS)와 브로드캐스팅(stride 0 가상 확장), 뷰/복사 판별을 원리로 설명한 뒤 pandas·Polars와의 계층 관계로 마무리하라.",
 "sum": "ndarray는 연속 버퍼를 dtype·shape·strides로 해석하는 동질 n차원 배열이며, 전치·슬라이싱은 strides만 바꾼 뷰다. 벡터화는 루프를 C(ufunc·BLAS)로 옮기고 무박싱 연속 메모리와 SIMD를 활용해 파이썬 루프보다 수십~수백 배 빠르다. 브로드캐스팅은 뒤 차원부터 맞춰 1인 축을 stride 0으로 가상 확장하고, 팬시 인덱싱·마스크는 복사를 만든다.",
 "essay": {
  "q": "NumPy 기반 배열 연산에 대하여 가. ndarray의 메모리 구조(dtype, shape, strides, C/F 순서)와 뷰·복사 판별 나. 벡터화가 파이썬 루프보다 빠른 원리와 브로드캐스팅 규칙 다. pandas·Polars 등 데이터프레임 계층과의 관계 및 최신 동향(NumPy 2.0, pandas 3.0)",
  "intro": "NumPy의 ndarray는 파이썬 과학계산·데이터·AI 생태계의 공통 메모리 표현으로, 그 구조를 이해해야 성능과 정확성을 함께 확보할 수 있다.",
  "body": [
   "ndarray = 연속 버퍼 + dtype + shape + strides + 플래그, C/F 순서와 캐시 지역성, 오프셋 계산",
   "뷰(슬라이싱·전치·연속 reshape) vs 복사(팬시 인덱싱·불리언 마스크·비연속 reshape), shares_memory·base 확인, out=·제자리 연산",
   "벡터화 원리(C 루프, 무박싱, ufunc 타입별 커널, SIMD, BLAS), np.vectorize의 한계, 브로드캐스팅 규칙(뒤 차원, 1 확장, stride 0)",
   "pandas(라벨·이질 열, 3.0 CoW·str dtype), Polars(Rust·Arrow·지연 쿼리), GPU 계열(CuPy·PyTorch·JAX)"
  ],
  "concl": "데이터 처리 코드는 원소 루프 대신 배열 연산으로 사고를 전환하되, 뷰/복사와 dtype 오버플로 같은 의미론적 함정을 함께 관리해야 한다.",
  "kw": [
   "ndarray",
   "dtype",
   "strides",
   "브로드캐스팅",
   "벡터화",
   "ufunc",
   "뷰",
   "복사",
   "SIMD"
  ]
 },
 "rel": [
  "rt-perf",
  "rt-native",
  "eg-data"
 ]
}
);
