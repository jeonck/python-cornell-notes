/* 파이썬 코딩 코넬 노트 데이터 (lc3) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "lc-generator",
 "s": "lc",
 "area": "이터레이션",
 "title": "제너레이터와 지연 평가",
 "kw": [
  "yield",
  "제너레이터 객체",
  "gi_frame",
  "지연 평가",
  "제너레이터 표현식",
  "yield from",
  "send/throw/close",
  "파이프라인"
 ],
 "cues": [
  [
   "제너레이터 함수를 호출하면 무엇이 일어나고, 본문은 언제 실행되는가?",
   "① 본문은 실행되지 않고 제너레이터 객체만 생성된다(상태 GEN_CREATED). ② next()가 호출될 때마다 다음 yield까지 실행하고 값과 함께 프레임을 일시정지(GEN_SUSPENDED)한다. ③ 함수가 return하면 StopIteration(value=반환값)이 발생하며 GEN_CLOSED가 된다. 프레임(지역 변수·명령 위치)이 힙에 살아 있으므로 재개가 가능하다."
  ],
  [
   "지연 평가가 메모리에 주는 이점과 그 대가는?",
   "이점: 원소를 필요할 때 하나씩 만들어 메모리가 O(1)이고, 무한 수열·대용량 파일·스트림을 다룰 수 있으며 첫 결과가 빨리 나온다. 대가: 한 번만 순회 가능(소진), len()·인덱싱 불가, 예외가 소비 시점에 늦게 드러나고, 원본 데이터가 소비 전에 바뀌면 결과가 달라진다."
  ],
  [
   "리스트 컴프리헨션과 제너레이터 표현식의 차이는?",
   "대괄호 [ ]는 즉시 전체 리스트를 만들고, 괄호 ( )는 제너레이터 객체를 반환해 지연 평가한다(PEP 289, 2.4). 제너레이터 표현식은 가장 바깥 iterable만 즉시 평가하고 나머지는 소비 시 평가한다. sum(x*x for x in data)처럼 함수의 유일한 인자일 때는 괄호를 생략할 수 있다."
  ],
  [
   "yield from(PEP 380, 3.3)은 단순한 for 루프 + yield와 무엇이 다른가?",
   "① 하위 제너레이터의 값을 그대로 내보낼 뿐 아니라 send()·throw()·close()를 하위 제너레이터에 투명하게 전달한다. ② 하위 제너레이터의 return 값이 yield from 식의 값이 된다. ③ 이 위임 메커니즘이 3.4 asyncio의 제너레이터 기반 코루틴을 거쳐 3.5 async/await(PEP 492)의 await로 발전했다."
  ],
  [
   "send(), throw(), close()는 각각 무엇을 하는가?",
   "send(v)는 일시정지된 yield 식의 결과로 v를 넣고 재개한다(처음엔 send(None) 또는 next()로 기동). throw(exc)는 yield 지점에서 예외를 발생시킨다. close()는 GeneratorExit를 던져 finally 정리를 실행하게 하며, 제너레이터가 이를 무시하고 또 yield하면 RuntimeError가 난다. PEP 342(2.5)에서 도입되어 제너레이터를 코루틴으로 만들었다."
  ],
  [
   "PEP 479는 무엇을 바꿨고 왜 필요했나?",
   "제너레이터 본문에서 StopIteration이 새어 나오면 RuntimeError로 바꾼다(3.5 __future__, 3.7 기본). 이전에는 내부 next() 호출의 StopIteration이 조용히 제너레이터를 끝내 버려 버그가 숨었다. 제너레이터를 끝내려면 return을 쓴다."
  ]
 ],
 "notes": "## 1. 개념\n- 제너레이터 함수: 본문에 yield가 하나라도 있는 함수(PEP 255, 2.2). 호출하면 본문 대신 **제너레이터 객체**(이터레이터 프로토콜 __iter__/__next__ 구현)를 돌려준다.\n- 제너레이터 = \"일시정지 가능한 함수 프레임\". 일반 함수 프레임은 return과 함께 버려지지만, 제너레이터는 프레임을 객체가 붙잡고 있어 yield에서 멈췄다가 다음 next()에서 이어서 실행한다.\n- 지연 평가(lazy evaluation): 값이 실제로 필요할 때 계산. 이터레이터 프로토콜 위에서 파이프라인을 만들면 메모리 O(1)로 무한·대용량 데이터를 처리할 수 있다.\n\n## 2. 동작 원리 — 프레임 일시정지\n- 상태 4개: GEN_CREATED → (next) GEN_RUNNING → (yield) GEN_SUSPENDED → (return/예외/close) GEN_CLOSED. inspect.getgeneratorstate()로 확인.\n- gi_frame에 지역 변수(f_locals)와 마지막 명령 위치(f_lasti)가 보존된다. 종료 후 gi_frame은 None.\n- CPython 구현 세부(언어 사양 아님): 3.11부터 인터프리터 프레임 데이터가 제너레이터 객체 안에 내장되어, 재개 시 별도 프레임 할당이 없다. yield는 바이트코드 YIELD_VALUE, 재개 지점은 RESUME.\n\n~~~python\nimport inspect, sys\n\ndef countdown(n):\n    print('  시작')\n    while n > 0:\n        yield n\n        n -= 1\n    return 'done'\n\ng = countdown(2)\nprint(inspect.getgeneratorstate(g))    # GEN_CREATED  ('시작'은 아직 출력 안 됨)\nprint(next(g))                          # '  시작' 출력 후 2\nprint(g.gi_frame.f_locals)              # {'n': 2}\nprint(inspect.getgeneratorstate(g))    # GEN_SUSPENDED\nprint(next(g))                          # 1\ntry:\n    next(g)\nexcept StopIteration as e:\n    print('반환값:', e.value)           # 반환값: done\nprint(inspect.getgeneratorstate(g), g.gi_frame)   # GEN_CLOSED None\n\n# 지연 평가의 메모리 효과 (크기는 환경마다 다름 → 범위로 확인)\nlst = [x * 2 for x in range(1_000_000)]\ngen = (x * 2 for x in range(1_000_000))\nassert sys.getsizeof(lst) > 1_000_000 and sys.getsizeof(gen) < 1_000\nprint('리스트가 제너레이터보다', sys.getsizeof(lst) // sys.getsizeof(gen), '배 이상 큼')  # 예: 리스트가 제너레이터보다 ...배 이상 큼\n~~~\n\n## 3. 즉시 평가 vs 지연 평가\n| 구분 | 리스트(컴프리헨션) | 제너레이터(표현식/함수) |\n|---|---|---|\n| 평가 시점 | 생성 즉시 전체 | next() 호출 시 하나씩 |\n| 메모리 | O(n) | O(1) (프레임 하나) |\n| 재순회 | 가능 | 1회 소진, 다시 만들어야 함 |\n| len·인덱싱 | 가능 | 불가 |\n| 예외 발생 시점 | 생성 시 | 소비 시(디버깅 어려움) |\n| 적합 | 여러 번 쓰는 작은 결과 | 스트림·대용량·무한·조기 종료 |\n\n## 4. 양방향 통신 — send/throw/close와 yield from\n- PEP 342(2.5): yield가 \"식\"이 되어 send(v)로 값을 받는다. throw()는 yield 지점에서 예외, close()는 GeneratorExit 주입 → finally로 자원 정리.\n- PEP 380(3.3) yield from: 하위 제너레이터로의 완전한 위임(값·send·throw·close 전달, return 값 회수). 이것이 asyncio(3.4)의 @coroutine + yield from → async/await(PEP 492, 3.5)의 직계 조상이다. 지금은 코루틴은 async def로 쓰고, 제너레이터의 send는 상태 기계·파이프라인 등 특수 용도에만 쓴다.\n\n~~~python\ndef averager():\n    total = count = 0\n    avg = None\n    while True:\n        try:\n            x = yield avg          # send(x)로 값을 받음\n        except GeneratorExit:\n            print('  정리: 평균 계산기 종료')\n            raise                   # close()는 다시 올려야 함\n        if x is None:\n            return avg              # 이 값이 yield from 식의 값\n        total += x; count += 1\n        avg = total / count\n\ndef delegator(results):\n    while True:\n        r = yield from averager()   # send/throw/close 투명 전달\n        results.append(r)\n\nresults = []\nd = delegator(results)\nnext(d)                    # 기동(priming): 첫 yield까지 진행\nfor v in (10, 20, 30):\n    print(d.send(v))       # 10.0 / 15.0 / 20.0\nd.send(None)               # 하위 제너레이터 return → results에 20.0\nprint(results)             # [20.0]\nd.close()                  # '  정리: 평균 계산기 종료' (새로 시작된 averager가 정리됨)\n~~~\n\n## 5. 파이프라인 설계와 함정\n- 유닉스 파이프처럼 \"읽기 → 거르기 → 변환 → 집계\" 단계를 제너레이터로 연결하면 각 단계가 독립·재사용 가능하고, 전체가 한 원소씩 흐른다(첫 결과 지연 최소, islice로 조기 종료 시 나머지는 계산되지 않음).\n- 함정 ① 소진: 같은 제너레이터를 두 번 순회하면 두 번째는 빈 결과. ② PEP 479(3.7 기본): 본문에서 새어 나온 StopIteration은 RuntimeError가 된다. ③ 늦은 바인딩: 제너레이터 표현식은 가장 바깥 iterable만 즉시 평가하고, 조건식의 변수는 소비 시점 값을 쓴다. ④ 자원: 끝까지 소비되지 않은 제너레이터의 finally는 close()나 GC 때 실행되므로, 파일·소켓은 with로 감싸거나 contextlib.closing을 쓴다.\n- 컨텍스트 매니저와의 관계: @contextlib.contextmanager는 \"yield 한 번\"짜리 제너레이터의 일시정지를 __enter__/__exit__으로 바꾼 것이다(→ lc-context).\n\n~~~python\nfrom itertools import islice\n\ndef read_lines(lines):\n    for line in lines:\n        yield line.strip()\n\ndef only_errors(lines):\n    return (l for l in lines if 'ERROR' in l)\n\ndef parse(lines):\n    for l in lines:\n        ts, _, msg = l.partition(' ERROR ')\n        yield ts, msg\n\nlog = ['10:00 INFO ok', '10:01 ERROR disk', '10:02 ERROR net', '10:03 INFO ok']\npipeline = parse(only_errors(read_lines(log)))\nprint(list(islice(pipeline, 1)))   # [('10:01', 'disk')]\nprint(list(pipeline))              # [('10:02', 'net')]  ← 이어서 소비\nprint(list(pipeline))              # []  ← 소진\n\ndef bad():\n    it = iter([])\n    yield next(it)                 # StopIteration이 새어 나옴\ntry:\n    list(bad())\nexcept RuntimeError as e:\n    print('PEP 479:', e)           # PEP 479: generator raised StopIteration\n~~~\n\n## 6. 버전별 변화·최신 동향\n- PEP 255(2.2) 제너레이터 → PEP 289(2.4) 제너레이터 표현식 → PEP 342(2.5) send/throw/close → PEP 380(3.3) yield from → PEP 479(3.7 기본) StopIteration 변환 → PEP 492(3.5) async/await, PEP 525(3.6) 비동기 제너레이터.\n- 3.15 PEP 798: 제너레이터 표현식 안에서도 언패킹 허용, (*L for L in lists)는 평탄화 제너레이터.\n- 3.15: @contextmanager·ContextDecorator를 제너레이터 함수에 데코레이터로 붙이면 순회하는 동안 컨텍스트가 열려 있도록 바뀌었다(이전에는 제너레이터 객체 생성 직후 종료).\n\n> 기술사 포인트: \"제너레이터 = 힙에 보존된 일시정지 프레임\"이라는 한 문장으로 시작해, 상태 전이도 → 지연 평가의 메모리·지연시간 이점 → yield from이 async/await로 이어진 계보 순으로 쓰면 원리와 역사가 함께 드러난다.",
 "sum": "제너레이터는 yield에서 프레임을 일시정지했다가 next()로 재개하는 함수로, 원소를 필요할 때 하나씩 만들어 메모리 O(1)의 지연 평가 파이프라인을 가능하게 한다. send/throw/close(PEP 342)와 yield from(PEP 380)으로 양방향 위임이 가능해졌고 이것이 async/await의 기원이다. 1회 소진, 늦은 예외, 미소비 시 정리 지연이 대표 함정이다.",
 "essay": {
  "q": "파이썬 제너레이터에 대하여 가. 제너레이터 함수의 실행 모델(프레임 일시정지와 상태 전이) 나. 지연 평가의 이점과 한계 다. yield from과 코루틴(async/await)으로의 발전 과정을 설명하시오.",
  "intro": "제너레이터는 실행 상태를 보존한 채 값을 하나씩 내보내는 재개 가능한 함수로, 파이썬 이터레이션과 비동기 모델의 공통 기반이다.",
  "body": [
   "실행 모델: 호출 시 제너레이터 객체 생성(GEN_CREATED), next()마다 다음 yield까지 실행 후 GEN_SUSPENDED, return 시 StopIteration(value)과 GEN_CLOSED, gi_frame에 지역 변수·명령 위치 보존",
   "지연 평가 이점: 메모리 O(1), 무한·대용량 스트림, 첫 결과 지연 최소, islice 조기 종료 / 한계: 1회 소진, len·인덱싱 불가, 소비 시점 예외, 미소비 시 finally 지연",
   "양방향 통신: PEP 342 send/throw/close, GeneratorExit로 자원 정리, PEP 479로 StopIteration 누출 방지",
   "발전: PEP 380 yield from 위임(값·예외·return 값 전달) → asyncio 제너레이터 코루틴 → PEP 492 async/await, PEP 525 비동기 제너레이터"
  ],
  "concl": "대용량 데이터 처리에서는 제너레이터 파이프라인을 기본으로 하되, 재사용이 필요한 결과는 리스트로 구체화하고 자원은 with로 관리하는 것이 바람직하다.",
  "kw": [
   "GEN_SUSPENDED",
   "gi_frame",
   "지연 평가",
   "StopIteration",
   "send",
   "yield from",
   "PEP 380",
   "PEP 479",
   "async/await"
  ]
 },
 "rel": [
  "lc-iter",
  "lc-comprehension",
  "rt-asyncio"
 ]
},
{
 "id": "lc-comprehension",
 "s": "lc",
 "area": "이터레이션",
 "title": "컴프리헨션과 itertools",
 "kw": [
  "리스트 컴프리헨션",
  "바다코끼리 연산자",
  "PEP 709",
  "PEP 798",
  "itertools",
  "groupby",
  "batched",
  "가독성"
 ],
 "cues": [
  [
   "컴프리헨션의 for·if 절은 어떤 순서로 해석되는가?",
   "왼쪽에서 오른쪽으로, 일반 중첩 for·if 문을 위에서 아래로 쓴 순서와 같다. [x*y for x in A if x for y in B]는 for x in A: if x: for y in B: append(x*y)와 같다. 맨 앞 식만 가장 안쪽에서 평가된다."
  ],
  [
   "컴프리헨션의 반복 변수가 바깥으로 새지 않는 이유와 PEP 709(3.12)가 바꾼 것은?",
   "3.x에서 컴프리헨션은 별도 스코프(과거엔 숨은 중첩 함수)라서 반복 변수가 새지 않는다. PEP 709는 list/dict/set 컴프리헨션을 호출 지점에 인라인해 함수 객체 생성·호출 비용을 없앴다(컴프리헨션 자체 최대 약 2배 빠름). 반복 변수 격리 의미는 유지되고, 제너레이터 표현식은 인라인 대상이 아니다. 트레이스백에 별도 프레임이 사라지는 등 관찰 가능한 차이가 일부 있다."
  ],
  [
   "바다코끼리 연산자(:=, PEP 572, 3.8)를 컴프리헨션에서 쓰면 이름은 어느 스코프에 바인딩되는가?",
   "컴프리헨션을 감싼 스코프(함수·모듈)에 바인딩된다. 그래서 any(... (hit := x) ...) 뒤에 hit를 쓸 수 있다. 반복 변수를 :=로 재바인딩할 수 없고, 클래스 본문 안 컴프리헨션에서는 SyntaxError다. 계산 결과를 거르기와 출력에 두 번 쓰는 [y for x in xs if (y := f(x)) > 0] 패턴이 대표 용도다."
  ],
  [
   "itertools.groupby를 쓸 때 가장 흔한 실수는?",
   "groupby는 SQL GROUP BY가 아니라 \"연속된 같은 키\"만 묶는다. 전체를 키별로 묶으려면 먼저 같은 key로 sorted()해야 한다. 또 각 그룹은 원본을 공유하는 이터레이터라서 다음 그룹으로 넘어가면 이전 그룹은 소진되므로 필요하면 list()로 즉시 구체화한다."
  ],
  [
   "batched(3.12)와 pairwise(3.10)는 각각 무엇을 대체하는가?",
   "batched(it, n)은 n개씩 튜플로 자르는 청크 레시피를 대체하며(마지막은 짧을 수 있음), 3.13부터 strict=True면 불완전한 마지막 묶음에 ValueError. pairwise(it)는 zip(a, a[1:]) 같은 인접 쌍 관용구를 대체하며 이터레이터에도 동작한다."
  ],
  [
   "3.15 PEP 798 컴프리헨션 내 언패킹은 무엇을 가능하게 하나?",
   "[*L for L in lists]로 이중 for 없이 평탄화하고, {**d for d in dicts}로 딕셔너리를 병합(뒤의 값이 이김)한다. 집합 {*s for s in sets}, 제너레이터 표현식 (*L for L in lists), 비동기 제너레이터 표현식에도 적용된다. PEP 448의 언패킹을 컴프리헨션으로 확장한 것이다."
  ]
 ],
 "notes": "## 1. 개념\n- 컴프리헨션: 이터러블에서 새 컨테이너를 선언적으로 만드는 식. 리스트 [식 for ...], 집합 {식 for ...}, 딕셔너리 {k: v for ...}, 그리고 지연 평가판인 제너레이터 표현식 (식 for ...).\n- itertools: C로 구현된 지연 이터레이터 조합 도구(무한: count·cycle·repeat / 종료형: chain·islice·accumulate·groupby·pairwise·batched / 조합형: product·permutations·combinations). APL·Haskell·SML에서 영감을 받은 \"이터레이터 대수\".\n- 둘 다 \"루프를 손으로 쓰지 않고 데이터 흐름을 선언\"하는 도구이며, 가독성이 깨지는 지점에서 일반 for 문으로 돌아가는 판단이 핵심이다.\n\n## 2. 동작 원리 — 스코프와 인라인(PEP 709)\n- 절 순서: for·if 절은 왼쪽→오른쪽이 바깥→안쪽 중첩 순서. 맨 앞 식만 가장 안쪽에서 평가.\n- 스코프: 3.x에서 반복 변수는 새지 않는다. 가장 바깥 iterable만 감싼 스코프에서 즉시 평가되고 나머지는 컴프리헨션 스코프에서 평가된다.\n- PEP 709(3.12): list/dict/set 컴프리헨션을 숨은 함수 대신 호출 지점에 인라인. 바이트코드에서 MAKE_FUNCTION·CALL이 사라지고 LOAD_FAST_AND_CLEAR로 바깥 같은 이름을 잠시 보관했다 복원한다. 제너레이터 표현식은 여전히 별도 코드 객체.\n- 클래스 본문 함정: 클래스 스코프는 클로저로 보이지 않으므로, 클래스 본문 컴프리헨션의 안쪽 절에서 클래스 변수를 참조하면 NameError(가장 바깥 iterable은 예외).\n\n~~~python\nimport dis, sys\n\ndef f(xs):\n    return [x * 2 for x in xs]\n\nops = {i.opname for i in dis.get_instructions(f)}\nprint(sys.version_info >= (3, 12) and 'MAKE_FUNCTION' not in ops)   # True (3.12+ 인라인)\nprint('LOAD_FAST_AND_CLEAR' in ops)                                  # True\n\nx = 'outer'\n_ = [x for x in range(3)]\nprint(x)                         # outer  (반복 변수는 새지 않음)\n\ndata = [3, -1, 4, -5]\nif any((neg := v) < 0 for v in data):\n    print('첫 음수:', neg)       # 첫 음수: -1  (:=는 감싼 스코프에 바인딩)\n\nclass Cfg:\n    base = 10\n    try:\n        vals = [base + i for i in range(2)]   # 안쪽 식의 base는 클래스 변수 못 봄\n    except NameError as e:\n        err = str(e)\nprint(Cfg.err)                   # name 'base' is not defined\n~~~\n\n## 3. 선택 기준 표\n| 상황 | 권장 | 이유 |\n|---|---|---|\n| 변환·필터 1~2단 | 컴프리헨션 | 선언적, 루프보다 빠름 |\n| 결과를 한 번 소비(sum·any·join) | 제너레이터 표현식 | 메모리 O(1), 단락 평가 |\n| 중첩 3단 이상·부수효과·예외 처리 | 일반 for 문 | 가독성, 디버깅 |\n| 평탄화 | chain.from_iterable / 3.15 [*L for L in Ls] | 의도가 드러남 |\n| 연속 구간 묶기 | groupby(정렬 후) | 지연, 메모리 효율 |\n| n개씩 자르기 | batched(3.12) | 레시피 대체 |\n| 인접 쌍 | pairwise(3.10) | 이터레이터에도 동작 |\n| 누적합·최댓값 추이 | accumulate | func·initial(3.8) 지정 |\n| 데카르트 곱 | product | 중첩 for 대체 |\n\n~~~python\nfrom itertools import chain, islice, groupby, product, accumulate, pairwise, batched, count\nimport operator\n\nprint(list(chain.from_iterable([[1, 2], [3], []])))        # [1, 2, 3]\nprint(list(islice(count(10, 5), 3)))                        # [10, 15, 20]  무한 수열도 안전\nprint(list(accumulate([3, 1, 4, 1, 5], max)))               # [3, 3, 4, 4, 5]\nprint(list(accumulate([1, 2, 3], operator.mul, initial=1))) # [1, 1, 2, 6]\nprint(list(pairwise('abcd')))                               # [('a', 'b'), ('b', 'c'), ('c', 'd')]\nprint(list(batched(range(7), 3)))                           # [(0, 1, 2), (3, 4, 5), (6,)]\nprint(len(list(product('ab', repeat=3))))                   # 8\n\nlogs = ['web', 'db', 'web', 'web', 'db']\nprint([(k, len(list(g))) for k, g in groupby(logs)])\n# [('web', 1), ('db', 1), ('web', 2), ('db', 1)]  ← 연속 구간만 묶음\nprint({k: len(list(g)) for k, g in groupby(sorted(logs))})  # {'db': 2, 'web': 3}\n\ntry:\n    list(batched('abcde', 2, strict=True))                  # strict는 3.13+\nexcept ValueError as e:\n    print(e)                                                # batched(): incomplete batch\n~~~\n\n## 4. 함정과 설계 판단\n- 부수효과 금지: [print(x) for x in xs]는 버려지는 리스트를 만든다. 부수효과는 for 문으로.\n- 중첩 컴프리헨션의 행렬 함정: [[0]*3]*3은 같은 리스트 3개 참조. [[0]*3 for _ in range(3)]으로 만든다.\n- 늦은 바인딩: [lambda: i for i in range(3)]의 람다는 모두 마지막 i를 본다(기본 인자 i=i로 고정).\n- 성능: 컴프리헨션이 append 루프보다 빠른 이유는 LIST_APPEND 전용 바이트코드와(3.12+) 호출 비용 제거. 그러나 가독성이 더 중요하다 — \"한 줄에 읽히지 않으면 for 문\"이 실무 기준.\n- :=는 \"같은 계산을 두 번 하지 않기 위해\"서만. 남용하면 데이터 흐름이 숨는다.\n\n~~~python\n# Python 3.15\nlists = [[1, 2], [3, 4], [5]]\nprint([*L for L in lists])                  # [1, 2, 3, 4, 5]  (PEP 798)\nprint({*s for s in [{1, 2}, {2, 3}]})       # {1, 2, 3}\ndicts = [{'a': 1}, {'b': 2}, {'a': 3}]\nprint({**d for d in dicts})                 # {'a': 3, 'b': 2}  뒤의 값이 이김\nprint(list((*L for L in lists)))            # [1, 2, 3, 4, 5]\nassert [*L for L in lists] == [x for L in lists for x in L]\n~~~\n\n## 5. 버전별 변화·최신 동향\n- 2.0 리스트 컴프리헨션(PEP 202), 2.4 제너레이터 표현식(PEP 289), 2.7/3.0 dict 컴프리헨션(PEP 274)·set 컴프리헨션, 3.0 반복 변수 누출 제거.\n- 3.8 PEP 572 :=, accumulate initial. 3.10 pairwise, zip(strict=True)(PEP 618). 3.12 PEP 709 인라인, batched. 3.13 batched strict. 3.14 itertools 객체의 copy·deepcopy·pickle 지원 제거(3.12에서 폐기 예고).\n- 3.15 PEP 798 컴프리헨션·제너레이터 표현식 내 */** 언패킹.\n\n> 기술사 포인트: 컴프리헨션은 \"스코프 격리 + 인라인 최적화(PEP 709)\"라는 내부 구조로, itertools는 \"C 구현 지연 이터레이터 대수\"로 설명하고, 마지막에 가독성 기준(중첩 2단·부수효과 없음)을 견해로 제시하면 균형 잡힌 답안이 된다.",
 "sum": "컴프리헨션은 이터러블에서 컨테이너를 선언적으로 만드는 식으로, 3.x에서 반복 변수를 격리하고 3.12 PEP 709로 인라인되어 호출 비용이 사라졌다. :=(PEP 572)는 감싼 스코프에 바인딩되고, 3.15 PEP 798은 컴프리헨션 내 언패킹을 허용한다. itertools는 chain·islice·groupby·batched·pairwise 등 C 구현 지연 이터레이터로 메모리 효율적 데이터 흐름을 만들며, groupby는 정렬 후 써야 한다.",
 "essay": {
  "q": "파이썬 컴프리헨션과 itertools에 대하여 가. 컴프리헨션의 평가 순서와 스코프 규칙(PEP 572, PEP 709 포함) 나. itertools 주요 함수의 동작과 활용 다. 가독성과 성능 관점의 선택 기준을 설명하시오.",
  "intro": "컴프리헨션과 itertools는 반복을 선언적 데이터 흐름으로 표현하는 파이썬의 핵심 관용구로, 내부 스코프 규칙과 지연 평가 특성을 이해해야 올바르게 쓸 수 있다.",
  "body": [
   "평가 순서: for·if 절은 왼쪽→오른쪽 중첩 순, 가장 바깥 iterable만 즉시 평가, 반복 변수는 격리, 클래스 본문 스코프 함정",
   "PEP 709(3.12) 인라인: MAKE_FUNCTION 제거, LOAD_FAST_AND_CLEAR, 제너레이터 표현식 제외 / PEP 572 :=는 감싼 스코프 바인딩 / 3.15 PEP 798 언패킹",
   "itertools: chain.from_iterable 평탄화, islice 무한 수열 절단, groupby 연속 키(정렬 선행), accumulate, pairwise(3.10), batched(3.12, strict 3.13), product",
   "선택 기준: 1~2단 변환은 컴프리헨션, 1회 소비는 제너레이터 표현식, 중첩 3단·부수효과는 for 문, 늦은 바인딩·[[0]*3]*3 함정"
  ],
  "concl": "성능 차이보다 읽는 사람이 한 번에 이해할 수 있는가를 우선 기준으로 삼고, 대용량에서는 itertools 지연 조합으로 메모리를 통제하는 것이 바람직하다.",
  "kw": [
   "평가 순서",
   "스코프",
   "PEP 709",
   "인라인",
   "PEP 572",
   "groupby",
   "batched",
   "PEP 798",
   "가독성"
  ]
 },
 "rel": [
  "lc-generator",
  "lc-iter",
  "lc-functional"
 ]
},
{
 "id": "lc-exception",
 "s": "lc",
 "area": "예외·컨텍스트·문법",
 "title": "예외 처리 메커니즘",
 "kw": [
  "BaseException",
  "try/except/else/finally",
  "raise from",
  "__cause__/__context__",
  "ExceptionGroup",
  "except*",
  "add_note",
  "제로 코스트 예외"
 ],
 "cues": [
  [
   "BaseException과 Exception을 나눈 이유는? except Exception과 bare except의 차이는?",
   "KeyboardInterrupt·SystemExit·GeneratorExit는 오류가 아니라 제어 신호라서 BaseException 직속으로 두었다(PEP 352). except Exception은 이들을 통과시켜 Ctrl+C와 sys.exit()가 동작하지만, bare except:와 except BaseException은 이것까지 삼켜 프로그램이 멈추지 않는 버그를 만든다. 잡았다면 다시 raise해야 한다."
  ],
  [
   "try/except/else/finally의 실행 순서와 else 절의 존재 이유는?",
   "try 본문 → 예외 시 맞는 except, 예외가 없으면 else → 어느 경로든 마지막에 finally. else에 두는 코드는 예외가 없을 때만 실행되면서 try의 감시 범위 밖이라, 의도하지 않은 예외를 잘못 잡는 일을 막는다. try 블록은 실패가 예상되는 최소 범위로 좁힌다."
  ],
  [
   "raise X from Y, 암묵적 체이닝, raise X from None의 차이는?",
   "except 블록에서 새 예외를 올리면 원래 예외가 __context__에 자동 저장된다(\"During handling ... another exception occurred\"). from Y는 __cause__=Y로 명시적 원인을 남긴다(\"The above exception was the direct cause\"). from None은 __suppress_context__=True로 문맥 출력을 숨긴다(PEP 3134, 409, 415)."
  ],
  [
   "ExceptionGroup과 except*(PEP 654, 3.11)는 왜 필요했나?",
   "동시 작업(asyncio.TaskGroup 등)에서 여러 예외가 동시에 발생하면 하나만 올릴 수 없다. ExceptionGroup은 예외 여러 개를 트리로 묶고, except*는 그룹에서 맞는 타입만 골라 처리하며 나머지는 다시 그룹으로 올린다. 한 그룹에 여러 except* 절이 각각 실행될 수 있다는 점이 except와 다르다."
  ],
  [
   "3.11의 \"제로 코스트 예외\"란 무엇이며, EAFP 스타일과 어떤 관계인가?",
   "try 진입 시 SETUP_FINALLY 같은 런타임 명령을 실행하는 대신, 컴파일 시 예외 테이블을 만들어 예외가 실제 발생할 때만 테이블을 조회한다. 그래서 예외가 없을 때 try 비용이 거의 0이다(CPython 구현 세부). 예외가 드물면 EAFP(일단 시도하고 예외 처리)가 LBYL(먼저 검사)보다 싸고 경쟁 조건도 없다. 단 예외 발생 자체는 여전히 비싸다."
  ],
  [
   "3.14의 PEP 758과 PEP 765는 각각 무엇을 바꿨나?",
   "PEP 758: as가 없을 때 except TimeoutError, ConnectionRefusedError:처럼 괄호 없이 여러 타입을 쓸 수 있다(except*도 동일, as가 있으면 여전히 괄호 필요). PEP 765: finally 블록을 빠져나가는 return·break·continue에 SyntaxWarning을 낸다. 이런 코드는 진행 중이던 예외를 조용히 삼키기 때문이다."
  ]
 ],
 "notes": "## 1. 개념\n- 예외: 정상 흐름을 벗어나는 사건을 호출 스택 위로 전파하는 제어 구조. 처리기를 만날 때까지 프레임을 되감고(unwinding), 없으면 sys.excepthook이 트레이스백을 출력하고 종료.\n- 계층: BaseException ─ SystemExit · KeyboardInterrupt · GeneratorExit · BaseExceptionGroup · Exception(─ ValueError, LookupError(KeyError, IndexError), OSError(FileNotFoundError ...), ExceptionGroup ...). 애플리케이션 예외는 항상 Exception 하위로 정의한다.\n- 철학: EAFP(Easier to Ask Forgiveness than Permission). 파일 존재를 검사한 뒤 여는 LBYL은 검사와 사용 사이 경쟁 조건(TOCTOU)이 있다.\n\n## 2. 실행 순서와 finally\n| 경로 | 실행되는 절 |\n|---|---|\n| 예외 없음 | try → else → finally |\n| 예외 발생·잡힘 | try(중단) → 해당 except → finally |\n| 예외 발생·안 잡힘 | try(중단) → finally → 상위로 전파 |\n| try 안에서 return | 반환값 확정 → finally 실행 → 반환 |\n| finally 안에서 return | 진행 중 예외·반환값을 덮어씀(3.14부터 SyntaxWarning, PEP 765) |\n\n~~~python\ntrace = []\ndef run(fail):\n    try:\n        trace.append('try')\n        if fail:\n            raise ValueError('bad')\n    except ValueError:\n        trace.append('except')\n    else:\n        trace.append('else')\n    finally:\n        trace.append('finally')\n\nrun(False); print(trace)          # ['try', 'else', 'finally']\ntrace.clear(); run(True); print(trace)   # ['try', 'except', 'finally']\n\ndef ret():\n    try:\n        return 'try'\n    finally:\n        print('finally 먼저')     # finally 먼저\nprint(ret())                       # try\n~~~\n\n## 3. 체이닝과 부가 정보\n- 암묵적: except 안에서 다른 예외가 나면 __context__에 원래 예외 저장. 명시적: raise New from orig → __cause__. 숨김: from None → __suppress_context__=True (PEP 3134 3.0, PEP 409 3.3, PEP 415).\n- 라이브러리 경계에서 저수준 예외(KeyError, OSError)를 도메인 예외로 바꿀 때 from으로 원인을 보존하는 것이 정석. 원인을 숨기는 from None은 내부 구현이 사용자에게 의미 없을 때만.\n- add_note(PEP 678, 3.11): 예외 객체에 문맥 문자열을 덧붙여 트레이스백 끝에 출력(__notes__). 재시도 횟수·입력 파일명 등.\n- 트레이스백: 3.11 PEP 657 세부 위치(^^^^ 표시), 3.13 컬러 트레이스백, 3.10~ \"Did you mean\" 제안 지속 개선.\n\n~~~python\nclass ConfigError(Exception):\n    pass\n\ndef load(cfg, key):\n    try:\n        return cfg[key]\n    except KeyError as e:\n        err = ConfigError(f'필수 설정 누락: {key}')\n        err.add_note('config.yaml을 확인하세요')\n        raise err from e\n\ntry:\n    load({}, 'db_url')\nexcept ConfigError as e:\n    print(repr(e.__cause__))           # KeyError('db_url')\n    print(e.__context__ is e.__cause__) # True  (암묵적 문맥도 자동 저장)\n    print(e.__notes__)                  # ['config.yaml을 확인하세요']\n\ntry:\n    try:\n        1 / 0\n    except ZeroDivisionError:\n        raise ValueError('숨김') from None\nexcept ValueError as e:\n    print(e.__suppress_context__, type(e.__context__).__name__)  # True ZeroDivisionError\n~~~\n\n## 4. ExceptionGroup과 except* (PEP 654, 3.11)\n- 동시성(asyncio.TaskGroup, 3.11)이나 여러 검증 오류를 모아 올릴 때 사용. ExceptionGroup(msg, [예외들])은 중첩 트리.\n- except* T: 그룹에서 T에 맞는 하위 그룹만 꺼내 처리, 나머지는 자동으로 다시 올림. 여러 except* 절이 모두 실행될 수 있다. except와 except*는 한 try에 섞을 수 없고, except* 안에서 break·continue·return 불가.\n- split(타입)·subgroup(조건)으로 프로그램적으로 분리.\n\n~~~python\ndef validate(user):\n    errors = []\n    if not user.get('name'):\n        errors.append(ValueError('name 비어 있음'))\n    if not isinstance(user.get('age'), int):\n        errors.append(TypeError('age는 int'))\n    if errors:\n        raise ExceptionGroup('검증 실패', errors)\n\ntry:\n    validate({'name': '', 'age': '7'})\nexcept* ValueError as eg:\n    print('값 오류:', [str(e) for e in eg.exceptions])   # 값 오류: ['name 비어 있음']\nexcept* TypeError as eg:\n    print('타입 오류:', [str(e) for e in eg.exceptions]) # 타입 오류: ['age는 int']\n\neg = ExceptionGroup('g', [KeyError('k'), OSError('o'), ExceptionGroup('inner', [KeyError('k2')])])\nmatch, rest = eg.split(KeyError)\nprint(len(match.exceptions), rest.exceptions)   # 2 (OSError('o'),)\n~~~\n\n## 5. 성능 — 제로 코스트 예외(3.11)\n- CPython 구현 세부(언어 사양 아님): 3.10까지는 try 진입마다 SETUP_FINALLY로 블록 스택에 항목을 쌓았다. 3.11부터 컴파일러가 코드 객체에 예외 테이블(co_exceptiontable)을 만들고, 예외가 실제 발생할 때만 명령 위치로 처리기를 찾는다 → 예외가 없으면 try 비용이 사실상 0.\n- 따라서 \"드문 실패\"는 EAFP가 유리. 반대로 루프에서 매번 예외가 나는 구조(예: 대부분 없는 키를 dict[k]로 조회)는 예외 객체 생성·트레이스백 비용 때문에 dict.get이 낫다.\n\n## 6. 3.14 문법 변화와 설계 판단\n~~~python\n# Python 3.14\nimport warnings\nok = 'try:\\n    pass\\nexcept TimeoutError, ConnectionRefusedError:\\n    pass\\n'\ncompile(ok, '<pep758>', 'exec'); print('PEP 758: 괄호 없는 except OK')\ntry:\n    compile('try:\\n    pass\\nexcept KeyError, IndexError as e:\\n    pass\\n', '<x>', 'exec')\nexcept SyntaxError as e:\n    print(e.msg)   # multiple exception types must be parenthesized when using 'as'\n\nsrc = 'def f():\\n    try:\\n        1/0\\n    finally:\\n        return 0\\n'\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter('always')\n    ns = {}\n    exec(compile(src, '<pep765>', 'exec'), ns)\nprint(w[0].category.__name__, w[0].message)   # SyntaxWarning 'return' in a 'finally' block\nprint(ns['f']())                               # 0  ← ZeroDivisionError가 조용히 사라짐\n~~~\n- 설계 판단: ① 잡을 수 있는 가장 구체적 타입만 잡는다. ② 로깅 후 재전파는 bare raise(트레이스백 보존). ③ 라이브러리는 자체 기반 예외 클래스(예: MyLibError)를 두고 경계에서 from으로 변환. ④ 정리는 finally보다 with(→ lc-context). ⑤ 예외를 제어 흐름 남용(정상 경로)으로 쓰지 않는다.\n\n## 7. 버전별 변화·최신 동향\n- 3.0 PEP 3134 체이닝, 3.3 PEP 409 from None, 3.11 PEP 654 ExceptionGroup·except*, PEP 678 add_note, PEP 657 세부 트레이스백 위치, 제로 코스트 예외, 3.13 컬러 트레이스백, 3.14 PEP 758·PEP 765, 3.15 오류 메시지 추가 개선(예: list.push → Did you mean '.append'?).\n\n> 기술사 포인트: 예외 계층(BaseException 분리 이유) → 실행 순서 표 → 체이닝 3종(__context__/__cause__/__suppress_context__) → ExceptionGroup → 제로 코스트 내부 구조 순으로 쓰고, \"가장 구체적으로 잡고, 원인은 보존하고, 정리는 with로\"를 견해로 맺는다.",
 "sum": "파이썬 예외는 BaseException 계층으로 제어 신호(KeyboardInterrupt 등)와 오류(Exception)를 구분하며, try → except/else → finally 순서로 실행된다. raise from과 암묵적 체이닝으로 원인을 보존하고, 3.11의 ExceptionGroup·except*·add_note가 동시 오류와 문맥 정보를 다룬다. 3.11 제로 코스트 예외로 예외가 없을 때 try 비용이 거의 없어 EAFP가 유리하며, 3.14는 괄호 없는 except(PEP 758)와 finally 탈출 경고(PEP 765)를 추가했다.",
 "essay": {
  "q": "파이썬 예외 처리에 대하여 가. 예외 계층 구조와 try/except/else/finally 실행 순서 나. 예외 체이닝과 ExceptionGroup(PEP 654) 다. 제로 코스트 예외의 원리와 예외 처리 설계 원칙을 설명하시오.",
  "intro": "예외 처리는 오류를 호출 스택 위로 전파해 처리 책임을 적절한 계층에 두는 메커니즘으로, 파이썬은 EAFP 철학과 풍부한 예외 객체 모델을 제공한다.",
  "body": [
   "계층: BaseException 아래 SystemExit·KeyboardInterrupt·GeneratorExit와 Exception 분리(PEP 352), bare except 위험 / 실행 순서: try→except 또는 else→finally, finally의 return이 예외를 삼킴(3.14 PEP 765 SyntaxWarning)",
   "체이닝: __context__(암묵), __cause__(raise from), __suppress_context__(from None), add_note(PEP 678) / 라이브러리 경계에서 도메인 예외로 변환",
   "ExceptionGroup·except*(3.11): 동시 작업 다중 오류, 부분 매칭과 나머지 재전파, split·subgroup, asyncio.TaskGroup 연계",
   "제로 코스트 예외(3.11): SETUP_FINALLY 블록 스택 대신 예외 테이블 조회, 정상 경로 비용 0 → EAFP 유리 / 설계 원칙: 구체적 타입, bare raise 재전파, 기반 예외 클래스, 정리는 with"
  ],
  "concl": "예외는 \"가장 구체적으로 잡고, 원인을 보존하며, 정리는 with에 맡기는\" 원칙으로 설계해야 장애 분석이 쉬운 시스템이 된다.",
  "kw": [
   "BaseException",
   "finally",
   "__cause__",
   "__context__",
   "ExceptionGroup",
   "except*",
   "add_note",
   "예외 테이블",
   "EAFP"
  ]
 },
 "rel": [
  "lc-context",
  "eg-errors-logging",
  "rt-asyncio"
 ]
},
{
 "id": "lc-context",
 "s": "lc",
 "area": "예외·컨텍스트·문법",
 "title": "컨텍스트 매니저와 with",
 "kw": [
  "__enter__/__exit__",
  "예외 억제",
  "contextmanager",
  "ExitStack",
  "suppress",
  "async with",
  "RAII",
  "nullcontext"
 ],
 "cues": [
  [
   "with 문은 내부적으로 어떤 순서로 동작하는가(PEP 343)?",
   "① 식을 평가해 매니저를 얻고 type(mgr).__enter__·__exit__를 조회(인스턴스가 아니라 타입에서 찾음) ② __enter__() 호출, 반환값을 as 대상에 바인딩 ③ 본문 실행 ④ 정상 종료면 __exit__(None, None, None), 예외면 __exit__(타입, 값, 트레이스백) 호출 ⑤ __exit__가 참 값을 반환하면 예외를 억제하고 아니면 다시 전파한다."
  ],
  [
   "__exit__가 True를 반환하면 무슨 일이 일어나며, 왜 위험할 수 있는가?",
   "본문에서 난 예외가 삼켜지고 with 다음 문장부터 실행이 계속된다. 의도치 않게 모든 예외를 억제하면 버그가 숨으므로, 특정 예외 타입만 확인해 True를 반환하거나 contextlib.suppress(특정예외)를 쓴다. None을 반환(기본)하면 예외는 그대로 전파된다."
  ],
  [
   "@contextmanager로 만든 매니저에서 try/finally가 필요한 이유는?",
   "yield 지점에서 본문의 예외가 제너레이터 안으로 다시 던져진다(gen.throw). try/finally가 없으면 예외 시 yield 뒤의 정리 코드가 실행되지 않는다. 예외를 억제하려면 except에서 잡고 다시 올리지 않으면 되며, 정리만 할 때는 finally를 쓴다."
  ],
  [
   "ExitStack은 어떤 문제를 해결하는가?",
   "열어야 할 자원 수가 실행 시점에 정해질 때(파일 N개 등) 중첩 with를 쓸 수 없다. ExitStack은 enter_context()·callback()으로 정리 작업을 LIFO 스택에 쌓고, 블록 종료 시 역순으로 모두 실행하며 중간 예외도 올바르게 전파한다. pop_all()로 \"모두 성공했을 때만 소유권 이전\" 패턴을 구현한다. 비동기는 AsyncExitStack(3.7)."
  ],
  [
   "파이썬 with와 C++ RAII의 차이는?",
   "RAII는 객체 수명(스코프 종료 시 소멸자)에 자원 해제를 묶는다. 파이썬은 GC·참조 카운팅이 언제 수거할지 언어 사양으로 보장하지 않으므로(PyPy 등은 지연), 수명 대신 with 블록이라는 명시적 문법 범위에 해제를 묶는다. __del__에 정리를 맡기지 말고 with를 쓰는 이유다."
  ],
  [
   "contextlib의 nullcontext, closing, chdir은 각각 언제 쓰는가?",
   "nullcontext(3.7, 비동기 지원 3.10)는 조건에 따라 매니저를 쓰거나 안 쓸 때 자리 채우기. closing은 close()만 있고 with 프로토콜이 없는 객체를 감싼다(비동기는 aclosing, 3.10). chdir(3.11)은 블록 동안 작업 디렉터리를 바꿨다가 복원하지만 프로세스 전역 상태를 바꾸므로 스레드·비동기 환경에서 안전하지 않다."
  ]
 ],
 "notes": "## 1. 개념\n- 컨텍스트 매니저: 코드 블록의 \"진입·종료\" 시점에 실행할 동작을 캡슐화한 객체. with 문(PEP 343, 2.5)이 __enter__/__exit__ 호출을 보장한다.\n- 목적: try/finally 패턴의 재사용. 파일·락·트랜잭션·임시 설정·타이머·소켓 등 \"얻으면 반드시 돌려줘야 하는\" 자원 관리.\n- 비동기판: __aenter__/__aexit__와 async with(PEP 492, 3.5).\n\n## 2. 동작 원리\n- with EXPR as VAR: 는 대략 다음과 같다(타입에서 특수 메서드 조회).\n\n~~~python-norun\nmgr = EXPR\nenter, exit_ = type(mgr).__enter__, type(mgr).__exit__\nVAR = enter(mgr)\ntry:\n    BODY\nexcept BaseException as e:\n    if not exit_(mgr, type(e), e, e.__traceback__):\n        raise            # 참 값이 아니면 재전파\nelse:\n    exit_(mgr, None, None, None)\n~~~\n- 여러 매니저는 왼쪽부터 진입, 오른쪽부터(역순) 종료. 3.10부터 괄호로 묶어 여러 줄에 쓸 수 있다(with (open(a) as f, open(b) as g):).\n\n~~~python\nclass Resource:\n    def __init__(self, name, swallow=()):\n        self.name, self.swallow = name, swallow\n    def __enter__(self):\n        print(f'enter {self.name}')\n        return self\n    def __exit__(self, exc_type, exc, tb):\n        print(f'exit {self.name}: {exc_type.__name__ if exc_type else None}')\n        return exc_type is not None and issubclass(exc_type, self.swallow)\n\nwith (Resource('A') as a,\n      Resource('B', swallow=(KeyError,)) as b):\n    raise KeyError('k')\nprint('계속 실행')\n# enter A / enter B / exit B: KeyError / exit A: None / 계속 실행\n# → B가 억제했으므로 A는 예외를 보지 못함\n\ntry:\n    with Resource('C'):\n        raise ValueError('v')\nexcept ValueError:\n    print('C는 억제 안 함 → 전파')   # exit C: ValueError 다음에 출력\n~~~\n\n## 3. contextlib 도구 비교\n| 도구 | 용도 | 도입 |\n|---|---|---|\n| contextmanager | 제너레이터 1회 yield로 매니저 작성 | 2.5 |\n| asynccontextmanager | 비동기판 | 3.7 |\n| suppress(*exc) | 특정 예외 무시 | 3.4 |\n| closing / aclosing | close()만 있는 객체 감싸기 | 2.5 / 3.10 |\n| ExitStack / AsyncExitStack | 동적 개수 자원, 콜백 LIFO | 3.3 / 3.7 |\n| nullcontext | 아무것도 안 하는 자리 채우기 | 3.7 |\n| redirect_stdout / redirect_stderr | 출력 임시 전환 | 3.4 / 3.5 |\n| chdir | 작업 디렉터리 임시 변경(스레드 비안전) | 3.11 |\n| ContextDecorator | 매니저를 데코레이터로도 사용 | 3.2 |\n\n~~~python\nfrom contextlib import contextmanager, suppress, ExitStack, nullcontext\nimport io, time\n\n@contextmanager\ndef timer(label, log):\n    start = time.perf_counter()\n    try:\n        yield log                      # as 대상\n    finally:                           # 예외가 나도 정리 실행\n        log.append(f'{label}: {time.perf_counter() - start >= 0}')\n\nlog = []\ntry:\n    with timer('job', log):\n        raise RuntimeError('x')\nexcept RuntimeError:\n    pass\nprint(log)                             # ['job: True']\n\nwith suppress(FileNotFoundError):\n    open('/없는/파일')\nprint('suppress 통과')                 # suppress 통과\n\n# ExitStack: 개수가 실행 시점에 정해지는 자원 + 모두 성공해야 소유권 이전\ndef open_all(names):\n    with ExitStack() as stack:\n        files = [stack.enter_context(io.StringIO(n)) for n in names]\n        stack.callback(print, '  (정리 콜백은 LIFO로 먼저 실행)')\n        return stack.pop_all(), files   # 성공 시 정리를 호출자에게 넘김\n\ncloser, files = open_all(['a', 'b', 'c'])\nprint([f.read() for f in files])       # ['a', 'b', 'c']\ncloser.close()                         # '  (정리 콜백은 LIFO로 먼저 실행)' 후 파일 닫힘\nprint(all(f.closed for f in files))    # True\n\ndef process(lock=None):\n    with lock if lock is not None else nullcontext():\n        return 'ok'\nprint(process())                       # ok\n~~~\n\n## 4. 비동기 컨텍스트 매니저\n- async with는 await 가능한 __aenter__/__aexit__를 호출. DB 커넥션 풀, aiohttp 세션, asyncio.timeout(3.11), asyncio.TaskGroup(3.11)이 모두 비동기 매니저다.\n\n~~~python\nimport asyncio\nfrom contextlib import asynccontextmanager\n\n@asynccontextmanager\nasync def connection(name):\n    print(f'connect {name}')\n    await asyncio.sleep(0)            # 실제로는 네트워크 연결\n    try:\n        yield f'<conn {name}>'\n    finally:\n        await asyncio.sleep(0)\n        print(f'close {name}')\n\nasync def main():\n    async with connection('db') as c:\n        print('use', c)\n    try:\n        async with asyncio.timeout(0.01):   # 3.11+\n            await asyncio.sleep(1)\n    except TimeoutError:\n        print('timeout')\n\nasyncio.run(main())\n# connect db / use <conn db> / close db / timeout\n~~~\n\n## 5. 설계 판단 — RAII와의 비교\n- RAII(C++)·Drop(Rust)은 객체 수명에 해제를 묶는다. 파이썬은 CPython의 참조 카운팅으로 즉시 해제되는 경우가 많지만 언어 사양은 이를 보장하지 않고(순환 참조, PyPy), 예외 트레이스백이 프레임을 붙잡아 해제가 늦어지기도 한다. 그래서 수명 대신 문법 범위(with)에 해제를 묶는다.\n- 판단 기준: ① 정리가 필요한 자원은 with를 지원하도록 만든다(__enter__가 self 반환). ② 예외 억제는 명시적·좁게. ③ 재진입(같은 매니저를 중첩 사용) 가능 여부를 문서화(RLock은 재진입, 파일은 1회용). ④ 생성자에서 자원을 얻고 __enter__는 self만 반환하는 설계와, __enter__에서 얻는 설계 중 후자가 \"with 없이 쓰면 누수\" 문제를 줄인다.\n\n## 6. 버전별 변화·최신 동향\n- 2.5 PEP 343 with, 3.1 한 문장에 여러 매니저, 3.5 async with, 3.7 asynccontextmanager·AsyncExitStack·nullcontext, 3.10 괄호 다중 with 공식화·aclosing, 3.11 chdir·asyncio.timeout.\n- 3.15: @contextmanager/@asynccontextmanager/ContextDecorator를 데코레이터로 제너레이터 함수·코루틴 함수·비동기 제너레이터 함수에 붙이면 순회·await 동안 컨텍스트를 유지(이전엔 객체 생성 직후 종료). ExitStack·AsyncExitStack이 임의의 디스크립터로 된 __enter__/__exit__도 지원.\n\n~~~python\n# Python 3.15\nfrom contextlib import contextmanager\n\n@contextmanager\ndef span(log):\n    log.append('enter'); yield; log.append('exit')\n\nlog = []\n@span(log)\ndef gen():\n    log.append('body1'); yield 1\n    log.append('body2'); yield 2\n\ng = gen()\nlog.append('created')\nlist(g)\nprint(log)   # ['created', 'enter', 'body1', 'body2', 'exit']  (3.14 이하: enter, exit, created, ...)\n~~~\n\n> 기술사 포인트: with를 \"try/finally의 재사용 가능한 캡슐화\"로 정의하고, __exit__의 반환값에 따른 억제 규칙 → contextlib 도구 표 → ExitStack 동적 자원 → RAII와의 차이(수명 vs 문법 범위)를 비교하면 설계 관점이 드러난다.",
 "sum": "컨텍스트 매니저는 __enter__/__exit__ 프로토콜로 블록의 진입·종료 동작을 캡슐화하며, with 문(PEP 343)이 예외가 나도 정리를 보장하고 __exit__가 참을 반환하면 예외를 억제한다. contextlib은 contextmanager·suppress·ExitStack·nullcontext·chdir 등을 제공하고, async with가 비동기 자원을 다룬다. 파이썬은 객체 수명이 아니라 문법 범위에 자원 해제를 묶는다는 점에서 RAII와 다르다.",
 "essay": {
  "q": "파이썬 컨텍스트 매니저에 대하여 가. with 문의 동작 원리와 예외 억제 규칙 나. contextlib 주요 도구(contextmanager, ExitStack 등)의 활용 다. C++ RAII와 비교한 자원 관리 설계 관점을 설명하시오.",
  "intro": "컨텍스트 매니저는 try/finally 패턴을 재사용 가능한 객체로 캡슐화해 자원 획득과 해제를 문법적으로 보장하는 파이썬의 자원 관리 메커니즘이다.",
  "body": [
   "동작 원리: 타입에서 __enter__/__exit__ 조회, __enter__ 반환값을 as에 바인딩, 종료 시 __exit__(타입, 값, 트레이스백), 참 반환 시 예외 억제, 다중 매니저는 역순 종료, 3.10 괄호 다중 with",
   "contextlib: contextmanager(제너레이터 1회 yield, try/finally 필수), suppress, closing/aclosing, nullcontext, chdir(3.11, 스레드 비안전), 3.15 데코레이터의 제너레이터 지원",
   "ExitStack: 동적 개수 자원, callback LIFO, pop_all 소유권 이전, AsyncExitStack / async with와 asyncio.timeout·TaskGroup",
   "RAII 비교: RAII는 객체 수명, 파이썬은 GC 시점 비보장으로 with 블록 범위에 해제를 묶음, __del__ 의존 금지, 재진입성 문서화"
  ],
  "concl": "정리가 필요한 모든 자원은 with 프로토콜을 지원하도록 설계하고 예외 억제는 좁고 명시적으로 하는 것이 견고한 파이썬 시스템의 기본이다.",
  "kw": [
   "__enter__",
   "__exit__",
   "예외 억제",
   "contextmanager",
   "ExitStack",
   "suppress",
   "async with",
   "RAII",
   "try/finally"
  ]
 },
 "rel": [
  "lc-exception",
  "lc-generator",
  "rt-asyncio"
 ]
},
{
 "id": "lc-match",
 "s": "lc",
 "area": "예외·컨텍스트·문법",
 "title": "구조적 패턴 매칭",
 "kw": [
  "match/case",
  "PEP 634",
  "캡처 패턴",
  "값 패턴",
  "클래스 패턴",
  "__match_args__",
  "가드",
  "소프트 키워드"
 ],
 "cues": [
  [
   "구조적 패턴 매칭은 C의 switch문과 무엇이 다른가?",
   "switch는 값 하나를 상수와 비교하는 분기이지만, match는 대상의 \"구조\"(시퀀스 길이·매핑 키·클래스 타입과 속성)를 검사하면서 동시에 하위 값을 이름에 바인딩(구조 분해)한다. fall-through가 없고 처음 맞는 case 하나만 실행되며, 아무것도 맞지 않으면 그냥 지나간다(예외 없음). 함수형 언어(ML·Rust·Scala)의 패턴 매칭에 가깝다."
  ],
  [
   "case RED: 처럼 상수 이름을 쓰면 왜 버그가 되는가? 해결책은?",
   "점 없는 이름은 값 비교가 아니라 \"캡처 패턴\"이라 무엇이든 매치하고 RED에 대상을 대입한다. 마지막 case가 아니면 이후 case가 도달 불가라 SyntaxError(irrefutable pattern)가 나고, 마지막이면 조용히 전부 매치된다. 상수는 Color.RED·mod.RED처럼 점 표기(값 패턴)로 쓰거나 가드(if x == RED)를 쓴다."
  ],
  [
   "시퀀스 패턴과 매핑 패턴의 매칭 규칙상 주의점은?",
   "시퀀스 패턴은 collections.abc.Sequence에 매치하되 str·bytes·bytearray는 제외한다(문자열을 글자로 분해하지 않도록). 길이가 정확히 맞아야 하며 *rest로 가변 길이를 받는다. 매핑 패턴은 명시한 키만 검사하는 부분 매치라 추가 키가 있어도 성공하며, 나머지는 **rest로 받는다."
  ],
  [
   "__match_args__는 무엇이고 dataclass에서는 어떻게 되는가?",
   "클래스 패턴에서 위치 인자 Point(x, y)를 어떤 속성에 대응시킬지 정하는 튜플이다. 없으면 위치 패턴을 쓸 수 없고 키워드 Point(x=0)만 가능하다. @dataclass는 필드 순서대로 __match_args__를 자동 생성한다(match_args=False로 끔, kw_only 필드는 제외). int(x)·str(s) 등 일부 내장 타입은 대상 자체를 위치 인자로 받는다."
  ],
  [
   "가드(case ... if 조건)는 언제 평가되고, 실패하면 바인딩은 어떻게 되는가?",
   "패턴이 구조적으로 맞아 이름이 바인딩된 뒤에 가드가 평가되고, 거짓이면 다음 case로 넘어간다. 이때 이미 바인딩된 이름은 되돌려지지 않을 수 있으므로(사양상 미보장) 실패한 case의 캡처 변수에 의존하면 안 된다."
  ],
  [
   "3.15에서 패턴 매칭에 생긴 변화는?",
   "match의 리터럴 패턴에서 단항 마이너스(case -1:)처럼 단항 플러스(case +1:)도 허용된다. 3.10 도입 이후 문법 자체는 거의 그대로이며, match·case·_는 소프트 키워드라 일반 변수명으로도 계속 쓸 수 있다(re.match 같은 기존 코드 호환)."
  ]
 ],
 "notes": "## 1. 개념\n- 구조적 패턴 매칭: match 대상 + 여러 case 패턴. 처음 맞는 case 하나만 실행하며, 맞으면 패턴 안의 이름에 하위 값이 바인딩된다(PEP 634 사양, PEP 635 동기, PEP 636 튜토리얼, 3.10).\n- 핵심 아이디어: \"형태 검사 + 구조 분해\"를 한 번에. isinstance·len·키 존재 검사 + 인덱싱을 줄줄이 쓰던 코드를 선언적으로 바꾼다.\n- match·case·_는 소프트 키워드(PEG 파서 덕분, 3.9 도입): 문맥상 match 문일 때만 키워드라 기존의 match 변수명·re.match와 충돌하지 않는다.\n\n## 2. 패턴 종류\n| 패턴 | 예 | 의미 |\n|---|---|---|\n| 리터럴 | case 0, 'quit', -1, None | ==로 비교(None·True·False는 is) |\n| 캡처 | case x | 무엇이든 매치, x에 바인딩(점 없는 이름) |\n| 와일드카드 | case _ | 무엇이든 매치, 바인딩 없음 |\n| 값 | case Color.RED | 점 표기 이름의 값과 == 비교 |\n| 시퀀스 | case [x, y, *rest] | Sequence(문자열 제외), 길이 일치 |\n| 매핑 | case {'type': t, **rest} | 부분 매치, 키 존재 + 값 패턴 |\n| 클래스 | case Point(x=0, y=yy) | isinstance + 속성 패턴 |\n| OR | 'quit'과 'exit'를 세로 막대로 연결 | 대안 중 하나(각 대안은 같은 이름 집합을 바인딩) |\n| AS | case [_, _] as pair | 하위 패턴 성공 시 전체를 바인딩 |\n| 가드 | case [x, y] if x == y | 패턴 성공 후 조건 평가 |\n\n~~~python\ndef handle(cmd: str):\n    match cmd.split():\n        case []:\n            return '빈 명령'\n        case ['quit' | 'exit']:\n            return '종료'\n        case ['go', ('north' | 'south' | 'east' | 'west') as d]:\n            return f'{d}로 이동'\n        case ['get', item, *rest] if not rest:\n            return f'{item} 획득'\n        case ['get', *items]:\n            return f'여러 개 획득: {items}'\n        case [verb, *_]:\n            return f'모르는 명령: {verb}'\n\nfor c in ['', 'quit', 'go north', 'get key', 'get key map', 'dance now']:\n    print(repr(c), '→', handle(c))\n# '' → 빈 명령 / 'quit' → 종료 / 'go north' → north로 이동\n# 'get key' → key 획득 / 'get key map' → 여러 개 획득: ['key', 'map'] / 'dance now' → 모르는 명령: dance\n~~~\n\n## 3. 함정 — 이름 캡처와 상수\n- 점 없는 이름은 언제나 캡처. case RED: 가 마지막이 아니면 컴파일 단계에서 SyntaxError, 마지막이면 모든 값이 매치되고 RED가 덮어써진다.\n- 상수는 Enum 멤버나 모듈 속성처럼 점 표기로 쓴다.\n\n~~~python\nfrom enum import Enum\n\nsrc = 'RED = 1\\nmatch 2:\\n    case RED:\\n        pass\\n    case _:\\n        pass\\n'\ntry:\n    compile(src, '<demo>', 'exec')\nexcept SyntaxError as e:\n    print(e.msg)   # name capture 'RED' makes remaining patterns unreachable\n\nclass Color(Enum):\n    RED = 1\n    GREEN = 2\n\ndef name(c):\n    match c:\n        case Color.RED:            # 값 패턴: c == Color.RED\n            return 'red'\n        case Color.GREEN:\n            return 'green'\n        case _:\n            return 'unknown'\nprint(name(Color.GREEN), name(3))  # green unknown\n\nmatch 'ab':\n    case [a, b]:\n        print('문자열이 분해됨?')\n    case str() as s:\n        print('str은 시퀀스 패턴 제외:', s)   # str은 시퀀스 패턴 제외: ab\n~~~\n\n## 4. 클래스·매핑 패턴과 활용 — JSON·AST\n- 클래스 패턴 Cls(p1, k=p2): isinstance(대상, Cls) 후 __match_args__로 위치 인자를 속성에 대응. @dataclass·namedtuple은 __match_args__ 자동 생성.\n- 매핑 패턴은 부분 매치라 JSON 이벤트·API 응답 분기에 적합. 단 키 존재만 보므로 값 타입까지 패턴으로 검증(str(name), int(n))하는 것이 안전.\n- 컴파일러·린터의 AST 변환(ast.BinOp(op=ast.Add())), 메시지 프로토콜 파싱, 상태 기계 전이에 특히 강하다.\n\n~~~python\nimport ast\nfrom dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n\ndef where(p):\n    match p:\n        case Point(0, 0):\n            return '원점'\n        case Point(x=0, y=y):\n            return f'y축 위 y={y}'\n        case Point(x, y) if x == y:\n            return f'대각선 {x}'\n        case Point():\n            return '기타 점'\nprint(Point.__match_args__, where(Point(0, 5)), where(Point(3, 3)))  # ('x', 'y') y축 위 y=5 대각선 3\n\ndef route(event: dict):\n    match event:\n        case {'type': 'login', 'user': str(user)}:\n            return f'login {user}'\n        case {'type': 'order', 'items': [_, *_] as items, **extra}:\n            return f'order {len(items)}건, 추가 키 {sorted(extra)}'\n        case {'type': str(t)}:\n            return f'미지원 {t}'\nprint(route({'type': 'login', 'user': 'ck', 'ip': '1.2.3.4'}))  # login ck  (추가 키 허용)\nprint(route({'type': 'order', 'items': [1, 2], 'coupon': 'X'})) # order 2건, 추가 키 ['coupon']\nprint(route({'type': 'login', 'user': 42}))                     # 미지원 login\n\ndef simplify(node):\n    match node:\n        case ast.BinOp(left=x, op=ast.Add(), right=ast.Constant(value=0)):\n            return simplify(x)                 # x + 0 → x\n        case ast.BinOp(left=ast.Constant(value=a), op=ast.Mult(), right=ast.Constant(value=b)):\n            return ast.Constant(a * b)         # 상수 접기\n        case _:\n            return node\ntree = ast.parse('3 * 4 + 0', mode='eval').body\nprint(ast.unparse(simplify(tree)))   # 12\n~~~\n\n## 5. 설계 판단\n- 언제 쓰나: 대상의 \"모양\"에 따라 분기하고 동시에 값을 꺼낼 때(명령·메시지·AST·JSON). 단순 값 분기는 dict 디스패치나 if/elif가 더 간단하다.\n- 성능: CPython은 case를 위에서부터 차례로 검사(점프 테이블 아님). 핫 루프의 다분기 상수 비교는 dict 조회가 빠르다.\n- 다형성과의 관계: 타입별 동작을 클래스 메서드로 두는 OOP 다형성과 대비된다. \"새 타입 추가\"가 잦으면 다형성, \"새 연산 추가\"가 잦으면(표현식 문제, Expression Problem) 패턴 매칭이 유리.\n- 철저성(exhaustiveness)은 런타임이 검사하지 않는다. mypy·pyright는 Enum·Literal·유니온에 대해 assert_never(typing, 3.11)로 누락을 잡아 준다.\n\n## 6. 버전별 변화·최신 동향\n- 3.10 PEP 634·635·636 도입. 이후 문법은 안정적. 3.15: 리터럴 패턴에 단항 + 허용(case +1:), 단항 -와 대칭.\n\n~~~python\n# Python 3.15\ndef sign(n):\n    match n:\n        case +1:\n            return 'plus one'\n        case -1:\n            return 'minus one'\n        case 0:\n            return 'zero'\n        case _:\n            return 'other'\nprint([sign(v) for v in (1, -1, 0, 7)])   # ['plus one', 'minus one', 'zero', 'other']\n~~~\n\n> 기술사 포인트: match를 \"switch의 파이썬판\"으로 쓰면 감점 요인이다. 구조 검사 + 구조 분해라는 정의 → 패턴 10종 표 → 캡처 함정(점 표기) → __match_args__ → 표현식 문제 관점의 다형성 비교 순으로 쓰면 설계 판단까지 보여 줄 수 있다.",
 "sum": "구조적 패턴 매칭(match/case, PEP 634·635·636, 3.10)은 대상의 구조를 검사하면서 하위 값을 이름에 바인딩하는 문법으로, 리터럴·캡처·와일드카드·값·시퀀스·매핑·클래스·OR·AS·가드 패턴을 제공한다. 점 없는 이름은 캡처라서 상수는 점 표기로 써야 하고, 클래스 패턴의 위치 인자는 __match_args__로 대응된다. JSON·명령·AST 처리에 강하며 3.15는 단항 + 리터럴을 허용했다.",
 "essay": {
  "q": "파이썬 구조적 패턴 매칭에 대하여 가. 도입 배경과 switch문과의 차이 나. 패턴의 종류와 매칭 규칙(__match_args__ 포함) 다. 대표적 함정과 활용 시 설계 판단 기준을 설명하시오.",
  "intro": "구조적 패턴 매칭은 데이터의 형태 검사와 구조 분해를 한 문장으로 표현하는 문법으로, 3.10에서 PEP 634·635·636으로 도입되었다.",
  "body": [
   "배경·차이: isinstance·len·키 검사·인덱싱 반복 제거, 함수형 언어 패턴 매칭 계보, switch와 달리 구조 분해·바인딩·fall-through 없음·불일치 시 예외 없음, 소프트 키워드",
   "패턴 종류: 리터럴(None·True·False는 is), 캡처, 와일드카드, 값(점 표기), 시퀀스(str 제외·*rest), 매핑(부분 매치·**rest), 클래스(isinstance + __match_args__, dataclass 자동 생성), OR, AS, 가드",
   "함정: 점 없는 상수 이름의 캡처(irrefutable SyntaxError), 가드 실패 시 바인딩 잔존, 순차 검사로 인한 성능, 철저성 미검사(assert_never)",
   "설계 판단: 모양 기반 분기(JSON·AST·명령)에 적합, 단순 값 분기는 dict 디스패치, 표현식 문제 관점에서 OOP 다형성과 선택 / 3.15 단항 + 리터럴"
  ],
  "concl": "패턴 매칭은 다형성을 대체하는 것이 아니라 데이터 중심 분기를 위한 보완 도구로, 타입 검사기와 함께 쓸 때 가장 안전하다.",
  "kw": [
   "구조 분해",
   "PEP 634",
   "캡처 패턴",
   "값 패턴",
   "시퀀스 패턴",
   "매핑 패턴",
   "__match_args__",
   "가드",
   "소프트 키워드"
  ]
 },
 "rel": [
  "lc-dataclass",
  "eg-typing-adv",
  "lc-collections"
 ]
},
{
 "id": "lc-strings",
 "s": "lc",
 "area": "예외·컨텍스트·문법",
 "title": "문자열 처리와 포매팅",
 "kw": [
  "f-string",
  "PEP 701",
  "t-string",
  "string.templatelib",
  "포맷 지정 미니 언어",
  "UTF-8",
  "str.join",
  "유니코드 정규화"
 ],
 "cues": [
  [
   "%, str.format, f-string은 각각 언제 평가되며 어떤 차이가 있나?",
   "% 포매팅은 C printf 계열의 오래된 방식, str.format(PEP 3101)은 메서드 호출로 템플릿과 값을 분리할 수 있어 템플릿을 나중에 적용할 때 쓴다. f-string(PEP 498, 3.6)은 소스에 쓰인 지점에서 즉시 평가되는 식으로, 전용 바이트코드(3.13 기준 FORMAT_SIMPLE·FORMAT_WITH_SPEC·BUILD_STRING, 버전마다 다름)로 컴파일되어 가장 빠르고 읽기 쉽다. 사용자 입력을 템플릿으로 받으면 안 되는 이유는 format도 속성 접근({0.__class__})이 가능하기 때문이다."
  ],
  [
   "PEP 701(3.12)이 f-string에 가져온 변화는?",
   "f-string을 문법(PEG)에 정식으로 편입해 ① 바깥과 같은 따옴표를 안쪽 식에 재사용 ② 식 부분에 역슬래시와 #주석 허용 ③ 여러 줄 식 허용 ④ 임의 깊이 중첩이 가능해졌다. 오류 위치도 정확해졌다. 이전에는 별도 토크나이저 규칙으로 처리해 제약이 많았다."
  ],
  [
   "f-string의 = 지정자와 !r·!s·!a 변환은 무엇인가?",
   "f\"{expr=}\"(3.8)은 식 텍스트와 값을 함께 출력하는 디버그용으로, 기본은 repr(형식 지정자를 주면 format 적용). !r은 repr(), !s는 str(), !a는 ascii()를 적용한 뒤 형식 지정자를 적용한다. 형식 지정자는 [[fill]align][sign][#][0][width][,_][.precision][type] 미니 언어를 따른다."
  ],
  [
   "t-string(PEP 750, 3.14)은 f-string과 무엇이 다르고 왜 SQL 인젝션 방지에 유용한가?",
   "f-string은 즉시 str로 합쳐져 어디까지가 사용자 값인지 정보가 사라진다. t-string은 str이 아니라 string.templatelib.Template 객체를 반환하며, 정적 문자열(strings)과 Interpolation(value·expression·conversion·format_spec)을 분리해 보존한다. 처리 함수가 값 부분만 이스케이프하거나 DB 자리표시자(?)로 바꿔 매개변수 바인딩할 수 있어 인젝션을 구조적으로 막는다. Template에는 자동 렌더링(__str__ 결합)이 없다."
  ],
  [
   "str과 bytes의 관계와 3.15 PEP 686의 의미는?",
   "str은 유니코드 코드 포인트 시퀀스, bytes는 바이트 시퀀스이며 encode/decode로 변환한다(3.0에서 분리). CPython은 PEP 393(3.3)으로 문자 범위에 따라 1·2·4바이트 폭을 고르는 유연한 내부 표현을 쓴다(구현 세부). 3.15 PEP 686부터 encoding 미지정 open() 등은 로캘과 무관하게 UTF-8이 기본이며, PYTHONUTF8=0 또는 -X utf8=0으로 되돌린다. 호환을 위해 encoding을 항상 명시하는 것이 좋다."
  ],
  [
   "반복문에서 s += piece 대신 \"\".join()을 권하는 이유는?",
   "str은 불변이라 += 마다 새 문자열을 할당·복사해 최악 O(n²)이 된다. join은 전체 길이를 먼저 계산해 한 번 할당하므로 O(n)이다. CPython에는 참조가 하나뿐일 때 제자리 확장하는 최적화가 있지만 구현 세부라 PyPy 등에서 보장되지 않는다. io.StringIO도 대안이다."
  ]
 ],
 "notes": "## 1. 개념\n- str: 불변 유니코드 코드 포인트 시퀀스(3.0부터 bytes와 분리). bytes: 불변 바이트 시퀀스. 경계에서 encode/decode, 내부는 str로 처리(\"유니코드 샌드위치\").\n- 포매팅 4세대: % 연산자 → string.Template(PEP 292, 2.4) → str.format(PEP 3101, 2.6/3.0) → f-string(PEP 498, 3.6) → t-string(PEP 750, 3.14).\n- CPython 구현 세부(언어 사양 아님): PEP 393(3.3) 유연한 문자열 표현 — 문자열 안 최대 코드 포인트에 따라 Latin-1(1바이트)·UCS-2(2)·UCS-4(4) 중 하나로 저장. 이모지 하나가 문자열 전체 폭을 4바이트로 만든다.\n\n## 2. 포매팅 비교\n| 방식 | 평가 시점 | 장점 | 주의 |\n|---|---|---|---|\n| % | 연산 시 | logging 지연 포매팅 관용구 | 튜플 1개 함정, 기능 제한 |\n| str.format | 호출 시 | 템플릿 재사용·국제화 | 사용자 템플릿 시 속성 접근 위험 |\n| f-string | 소스 위치 즉시 | 가장 빠르고 읽기 쉬움, = 디버그 | 템플릿 재사용 불가 |\n| string.Template | substitute 시 | $name, 사용자 제공 템플릿에 안전 | 서식 지정 없음 |\n| t-string | 리터럴 평가 시 Template 생성 | 값/정적 분리 보존, 안전한 처리 | 렌더링 함수가 필요 |\n\n- logging은 logger.info('%s', x)처럼 인자를 넘겨 실제 출력될 때만 포매팅(지연)하는 것이 권장.\n\n~~~python\nfrom datetime import date\nname, pi, n = 'ck', 3.14159, 1234567\nprint('%s: %.2f' % (name, pi))                # ck: 3.14\nprint('{0}: {1:.2f}'.format(name, pi))        # ck: 3.14\nprint(f'{name!r:>6}|{pi:08.3f}|{n:,}|{n:_x}')  #   'ck'|0003.142|1,234,567|12_d687\nprint(f'{pi=:.1f}, {n % 7 = }')               # pi=3.1, n % 7 = 5\nprint(f'{date(2026, 12, 21):%Y/%m/%d}')       # 2026/12/21  (__format__ 위임)\n\n# PEP 701(3.12+): 같은 따옴표 재사용, 역슬래시, 여러 줄 식과 주석\nitems = ['a', 'b']\nprint(f\"{\", \".join(items)}\")                  # a, b\nprint(f'{\"\\n\".join(items)!r}')                 # 'a\\nb'\ntotal = f'{sum(\n    x * 2      # 주석도 가능\n    for x in range(4)\n)}'\nprint(total)                                   # 12\n~~~\n- !r은 repr을 먼저 적용하므로 따옴표 포함 4글자 'ck'가 폭 6에 오른쪽 정렬된다. =는 식 텍스트의 공백까지 그대로 출력한다.\n\n## 3. t-string — 템플릿 문자열(PEP 750, 3.14)\n- t'...'는 str이 아니라 string.templatelib.Template. 순회하면 정적 문자열과 Interpolation이 번갈아 나온다. Template.strings·interpolations·values, Interpolation.value·expression·conversion·format_spec.\n- f-string처럼 식은 즉시 평가되지만 \"합치기\"를 미루고 처리 함수에 맡긴다. 용도: SQL 매개변수화, HTML 이스케이프, 구조화 로깅, 셸 명령 인자 분리.\n\n~~~python\n# Python 3.14\nimport sqlite3\nfrom string.templatelib import Template, Interpolation\n\ndef sql(t: Template):\n    parts, params = [], []\n    for item in t:\n        if isinstance(item, Interpolation):\n            parts.append('?')              # 값은 자리표시자로\n            params.append(item.value)\n        else:\n            parts.append(item)\n    return ''.join(parts), params\n\ndb = sqlite3.connect(':memory:')\ndb.execute('create table users(name text, role text)')\ndb.executemany('insert into users values (?, ?)', [('ck', 'admin'), ('kim', 'user')])\n\nevil = \"x' OR '1'='1\"\nquery, params = sql(t'select name from users where name = {evil}')\nprint(query, params)        # select name from users where name = ? [\"x' OR '1'='1\"]\nprint(db.execute(query, params).fetchall())   # []  ← 인젝션 무력화\n\nuser = 'ck'\nt = t'hello {user!r:>6}'\ni = t.interpolations[0]\nprint(type(t).__name__, t.strings, i.expression, i.conversion, i.format_spec)\n# Template ('hello ', '') user r >6\nprint(db.execute(*sql(t'select role from users where name = {user}')).fetchall())  # [('admin',)]\n~~~\n\n## 4. 인코딩·유니코드·성능\n- 인코딩: open()의 기본 인코딩은 3.14까지 로캘 의존(Windows cp949 등) → 3.15 PEP 686로 UTF-8 기본. encoding='locale'(3.10)로 명시적 로캘 지정, -X warn_default_encoding(3.10, PEP 597)으로 미지정 코드를 찾는다.\n- 정규화: 같은 글자도 코드 포인트 열이 다를 수 있다(é = U+00E9 또는 e + U+0301, 한글 완성형 vs 자모 분해 — macOS 파일명은 NFD 계열). 비교·검색·키 저장 전에 unicodedata.normalize('NFC'|'NFKC', s). 대소문자 무시 비교는 lower()보다 casefold()(독일어 ß → ss).\n- 결합 성능: 루프 +=는 최악 O(n²), ''.join(조각들)은 O(n).\n\n~~~python\nimport unicodedata, timeit\n\ns1, s2 = 'caf\\u00e9', 'cafe\\u0301'\nprint(s1 == s2, len(s1), len(s2))                                  # False 4 5\nprint(unicodedata.normalize('NFC', s1) == unicodedata.normalize('NFC', s2))  # True\nhan = unicodedata.normalize('NFD', '한')\nprint(len(han), [hex(ord(c)) for c in han])                        # 3 ['0x1112', '0x1161', '0x11ab']\nprint('Straße'.casefold() == 'STRASSE'.casefold())                 # True\nprint('한글'.encode('utf-8'), len('한글'.encode('utf-8')))         # b'\\xed\\x95\\x9c\\xea\\xb8\\x80' 6\ntry:\n    b'\\xed\\x95'.decode('utf-8')\nexcept UnicodeDecodeError as e:\n    print(e.reason)                                                # unexpected end of data\nprint(b'\\xed\\x95'.decode('utf-8', errors='replace'))               # �\n\nparts = [str(i) for i in range(20_000)]\ndef plus():\n    s = ''\n    for p in parts:\n        s += p\n    return s\nassert plus() == ''.join(parts)\nt_join = timeit.timeit(lambda: ''.join(parts), number=20)\nt_plus = timeit.timeit(plus, number=20)\nprint(f'join이 += 보다 {t_plus / t_join:.1f}배 빠름 (이 컨테이너에서 실측)')  # 예: join이 += 보다 6.8배 빠름 (파이썬 루프 비용 포함)\n~~~\n\n## 5. 설계 판단\n- 사람에게 보여 줄 문자열은 f-string, 다국어 템플릿은 format/gettext, 사용자 제공 템플릿은 string.Template, 다른 언어(SQL·HTML·셸)로 넘어가는 문자열은 t-string + 처리 함수 또는 드라이버의 매개변수 바인딩.\n- 바이트·텍스트 경계를 한 곳(입출력 계층)에 모으고 encoding을 항상 명시. 3.15 기본 UTF-8 전환은 로캘 의존 코드의 동작을 바꾸므로 CI에서 -X warn_default_encoding으로 점검.\n- 문자열 \"길이\"는 코드 포인트 수이지 화면 글자 수(grapheme)가 아니다. 이모지·결합 문자 처리에는 3.15의 unicodedata.iter_graphemes() 같은 도구가 필요하다.\n\n## 6. 버전별 변화·최신 동향\n- 3.3 PEP 393, 3.6 PEP 498 f-string, 3.8 = 지정자, 3.9 removeprefix/removesuffix(PEP 616), 3.10 encoding='locale'·EncodingWarning(PEP 597), 3.12 PEP 701 f-string 문법 정식화, 3.14 PEP 750 t-string.\n- 3.15: PEP 686 UTF-8 기본 인코딩, unicodedata가 Unicode 17.0.0으로 갱신되고 iter_graphemes()·block()·isxidstart() 등 추가, pprint의 t-string 지원. (unicodedata 버전: 3.13은 15.1.0, 3.14는 16.0.0 — 이 컨테이너에서 unidata_version으로 확인)\n\n> 기술사 포인트: 포매팅 방식을 \"평가 시점·안전성·용도\" 축으로 비교표를 그리고, t-string을 \"값과 구조를 분리 보존해 인젝션을 구조적으로 막는 장치\"로 설명한 뒤, 인코딩(PEP 686)과 정규화를 데이터 무결성 관점에서 덧붙이면 깊이가 드러난다.",
 "sum": "파이썬 문자열 포매팅은 %·str.format·f-string(PEP 498, 3.6)을 거쳐 3.12 PEP 701로 f-string 문법이 정식화되었고, 3.14 PEP 750 t-string은 정적 문자열과 보간 값을 분리한 Template 객체를 돌려줘 SQL·HTML 인젝션을 구조적으로 막는 처리를 가능하게 한다. str은 유니코드, bytes는 바이트이며 3.15 PEP 686로 기본 인코딩이 UTF-8이 되었다. 비교 전 유니코드 정규화와 casefold, 결합에는 join을 쓴다.",
 "essay": {
  "q": "파이썬 문자열 처리에 대하여 가. 포매팅 방식(%, str.format, f-string)의 발전과 PEP 701의 의미 나. 템플릿 문자열(t-string, PEP 750)의 구조와 보안상 활용 다. 인코딩과 유니코드 정규화 관점의 설계 고려사항을 설명하시오.",
  "intro": "문자열은 사람·시스템·다른 언어(SQL·HTML) 사이의 경계를 오가는 데이터로, 파이썬은 포매팅 문법과 유니코드 모델을 꾸준히 발전시켜 왔다.",
  "body": [
   "포매팅 발전: % → string.Template(PEP 292) → str.format(PEP 3101) → f-string(PEP 498, 3.6, 즉시 평가·전용 바이트코드) → = 지정자(3.8) → PEP 701(3.12) 같은 따옴표·역슬래시·주석·여러 줄 식",
   "t-string(3.14): Template(strings·interpolations·values)과 Interpolation(value·expression·conversion·format_spec), 결합을 처리 함수에 위임, SQL 자리표시자 변환·HTML 이스케이프로 인젝션 방지",
   "인코딩: str/bytes 분리, PEP 393 유연한 표현, 3.15 PEP 686 UTF-8 기본, encoding 명시·warn_default_encoding / 정규화: NFC·NFD·NFKC, 한글 자모 분해, casefold",
   "성능·기타: += 최악 O(n²) vs join O(n), logging 지연 포매팅, 코드 포인트와 grapheme 차이(3.15 iter_graphemes)"
  ],
  "concl": "출력용은 f-string, 다른 언어로 넘어가는 문자열은 t-string 또는 매개변수 바인딩, 경계에서는 encoding 명시와 정규화를 원칙으로 삼는 것이 안전하고 이식성 높은 설계다.",
  "kw": [
   "f-string",
   "PEP 701",
   "t-string",
   "Template",
   "Interpolation",
   "SQL 인젝션",
   "PEP 686",
   "정규화",
   "join"
  ]
 },
 "rel": [
  "eg-security",
  "rt-io",
  "lc-builtin-types"
 ]
}
);
