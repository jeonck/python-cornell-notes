/* 파이썬 코딩 코넬 노트 데이터 (lc2) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "lc-func",
 "s": "lc",
 "area": "함수와 스코프",
 "title": "함수 객체와 인자 전달",
 "kw": [
  "일급 함수",
  "__code__",
  "__defaults__",
  "call by sharing",
  "가변 기본값",
  "*args/**kwargs",
  "위치 전용 /",
  "키워드 전용 *"
 ],
 "cues": [
  [
   "파이썬의 인자 전달 방식을 call by value·call by reference와 구분해 설명하면?",
   "call by sharing(객체 참조에 의한 전달)이다. 호출 시 매개변수 이름이 호출자가 넘긴 \"같은 객체\"에 새로 바인딩된다. ① 함수 안에서 이름을 재바인딩(x = ...)하면 호출자에게 보이지 않고(값 전달처럼 보임) ② 가변 객체 내부를 변경(lst.append)하면 호출자에게 보인다(참조 전달처럼 보임). 참조 자체가 값으로 복사되는 것이지 변수의 별칭이 전달되는 것은 아니다."
  ],
  [
   "가변 기본값 함정이 생기는 원인과 표준 해법은?",
   "기본값 식은 호출 때가 아니라 def 문이 실행될 때 한 번만 평가되어 함수 객체의 __defaults__(키워드 전용은 __kwdefaults__)에 저장된다. 그래서 def f(acc=[])는 모든 호출이 같은 리스트를 공유한다. 해법은 None(또는 전용 센티넬)을 기본값으로 두고 함수 본문에서 새 객체를 만드는 것. 의도적인 캐시로 쓰는 관용구도 있지만 명시적 캐시(functools.cache)가 낫다."
  ],
  [
   "함수 객체(function)와 코드 객체(code)의 차이는?",
   "코드 객체는 컴파일 결과로 불변이며 바이트코드·상수·이름표(co_varnames, co_argcount, co_freevars 등)만 담는다. 함수 객체는 코드 객체에 실행 환경(__globals__, __defaults__, __kwdefaults__, __closure__, __dict__, __name__·__qualname__)을 묶은 것이다. 클로저 팩토리처럼 같은 코드 객체를 공유하는 함수 객체가 여러 개 생길 수 있다."
  ],
  [
   "매개변수 5종류와 선언 순서를 말하면?",
   "① 위치 전용(/ 앞, PEP 570, 3.8) ② 위치-또는-키워드 ③ *args 가변 위치(튜플로 수집) ④ 키워드 전용(* 또는 *args 뒤, PEP 3102, 3.0) ⑤ **kwargs 가변 키워드(dict로 수집). 순서는 이대로 고정이며, 기본값이 있는 위치 매개변수 뒤에 기본값 없는 위치 매개변수는 올 수 없다(키워드 전용은 예외)."
  ],
  [
   "위치 전용 매개변수(/)를 쓰는 설계상 이유 3가지는?",
   "① 매개변수 이름이 공개 API가 되지 않아 나중에 이름을 바꿔도 호출자가 깨지지 않는다 ② def f(self, /, **kwargs)처럼 **kwargs에 같은 이름(self 등)이 들어와도 충돌하지 않는다 ③ len(obj=x)가 안 되는 C 내장 함수와 의미를 맞추고, 이름 자체가 무의미한 인자(pow의 base 등)를 위치로만 받게 한다."
  ],
  [
   "CPython에서 함수 호출이 비싼 이유와 버전별 개선은?",
   "호출마다 프레임 준비, 인자 바인딩(기본값·키워드 매칭), 동적 타입 디스패치가 일어난다. 3.8 PEP 590 vectorcall로 인자용 임시 튜플·dict 생성을 줄였고, 3.11은 파이썬→파이썬 호출을 인터프리터 안에서 인라인 처리(C 스택 미사용)하고 PEP 659 적응형 특수화로 호출 경로를 빠르게 했다. 그래도 핫 루프의 작은 함수 호출은 여전히 상대적으로 비싸다."
  ]
 ],
 "notes": "## 1. 개념: 함수는 일급 객체\n- def 문은 \"실행되는 문장\"이다. 실행되면 코드 객체를 감싼 **function 객체**를 만들어 이름에 바인딩한다. 따라서 함수는 변수에 담고, 인자로 넘기고, 반환하고, 컨테이너에 넣을 수 있다(일급 객체).\n- 함수 객체는 속성 사전(__dict__)도 가진다. f.calls = 0 처럼 상태를 붙일 수 있지만, 상태가 필요하면 클로저나 클래스가 더 명확하다.\n\n## 2. 함수 객체 해부\n| 속성 | 담긴 것 | 비고 |\n|---|---|---|\n| __code__ | 코드 객체(바이트코드, co_varnames, co_argcount, co_posonlyargcount, co_kwonlyargcount) | 불변, 여러 함수가 공유 가능 |\n| __defaults__ | 위치 매개변수 기본값 튜플 | def 실행 시 1회 평가 |\n| __kwdefaults__ | 키워드 전용 기본값 dict | 없으면 None |\n| __globals__ | 정의된 모듈의 전역 이름공간 | 전역 조회의 출발점 |\n| __closure__ | 자유 변수의 셀 튜플 | 클로저가 아니면 None |\n| __qualname__ | outer.<locals>.inner 같은 정규 이름 | 디버깅·피클에 사용 |\n\n~~~python\ndef make_adder(n):\n    def add(x):\n        return x + n\n    return add\n\na1, a2 = make_adder(1), make_adder(10)\nprint(a1(5), a2(5))                       # → 6 15\nprint(a1 is a2, a1.__code__ is a2.__code__)   # → False True\nprint(a1.__qualname__)                    # → make_adder.<locals>.add\nprint(a1.__code__.co_varnames, a1.__code__.co_freevars)  # → ('x',) ('n',)\nprint([c.cell_contents for c in a2.__closure__])          # → [10]\n\ndef f(a, b=2, /, c=3, *args, d, e=5, **kw): pass\nco = f.__code__\nprint(co.co_posonlyargcount, co.co_argcount, co.co_kwonlyargcount)  # → 2 3 2\nprint(f.__defaults__, f.__kwdefaults__)   # → (2, 3) {'e': 5}\n~~~\n- co_argcount는 위치 전용을 포함한 위치 매개변수 수(a, b, c = 3)다. 함수 객체는 다르지만 코드 객체는 하나라는 점이 클로저 비용이 작은 이유다.\n\n## 3. 인자 전달: call by sharing\n- 호출 시 일어나는 일은 \"매개변수 이름 = 인자 객체\" 대입과 같다. 그래서 대입의 의미(이름 바인딩)가 그대로 적용된다.\n  - 재바인딩: 함수 안의 이름만 다른 객체를 가리키게 됨 → 호출자 영향 없음\n  - 내부 변경: 같은 객체를 고침 → 호출자도 변화를 봄\n\n~~~python\ndef rebind(lst):\n    lst = [99]          # 지역 이름만 새 객체로\ndef mutate(lst):\n    lst.append(99)      # 공유 객체를 변경\n\ndata = [1]\nrebind(data); print(data)   # → [1]\nmutate(data); print(data)   # → [1, 99]\n\ndef bad(item, acc=[]):      # 기본값은 def 실행 때 1번만 생성\n    acc.append(item)\n    return acc\nprint(bad(1), bad(2))       # → [1, 2] [1, 2]\nprint(bad.__defaults__)     # → ([1, 2],)\n\n_MISSING = object()         # None도 유효한 값일 때 쓰는 센티넬\ndef good(item, acc=_MISSING):\n    if acc is _MISSING:\n        acc = []\n    acc.append(item)\n    return acc\nprint(good(1), good(2))     # → [1] [2]\n~~~\n\n## 4. 매개변수 종류와 바인딩 규칙\n| 종류 | 문법 | 호출 방식 | 도입 |\n|---|---|---|---|\n| 위치 전용 | def f(a, /) | f(1)만 가능 | PEP 570, 3.8 |\n| 위치-또는-키워드 | def f(a) | f(1), f(a=1) | 처음부터 |\n| 가변 위치 | def f(*args) | 남는 위치 인자 → 튜플 | 처음부터 |\n| 키워드 전용 | def f(*, a) | f(a=1)만 가능 | PEP 3102, 3.0 |\n| 가변 키워드 | def f(**kw) | 남는 키워드 → dict | 처음부터 |\n\n- 바인딩 순서: 위치 인자를 왼쪽부터 채움 → 키워드 인자를 이름으로 매칭 → 남은 칸은 기본값 → 비면 TypeError. 호출 쪽 언패킹(f(*seq, **mapping), PEP 448로 여러 번 가능, 3.5)도 이 규칙에 들어간다.\n\n~~~python\nimport inspect\n\ndef connect(host, port=5432, /, *, timeout=3.0, **opts):\n    return host, port, timeout, opts\n\nprint(connect('db', timeout=1, ssl=True))   # → ('db', 5432, 1, {'ssl': True})\nfor call in (lambda: connect(host='db'), lambda: connect('db', 1, 2)):\n    try:\n        call()\n    except TypeError as e:\n        print('TypeError:', e)\n# → TypeError: connect() missing 1 required positional argument: 'host'\n# → TypeError: connect() takes from 1 to 2 positional arguments but 3 were given\n\ndef f(self, /, **kw):        # 위치 전용이라 kw에 'self'가 들어와도 충돌 없음\n    return kw\nprint(f(0, self=1))          # → {'self': 1}\n\nsig = inspect.signature(connect)\nprint([p.kind.name for p in sig.parameters.values()])\n# → ['POSITIONAL_ONLY', 'POSITIONAL_ONLY', 'KEYWORD_ONLY', 'VAR_KEYWORD']\nargs = ('db',); kwargs = {'timeout': 9}\nprint(connect(*args, **kwargs)[2])          # → 9\n~~~\n- 첫 번째 오류 메시지가 보여주듯, 위치 전용 매개변수는 이름으로 넘기면 \"누락\"으로 취급된다(host='db'는 **opts로 흘러감).\n\n## 5. 함정·설계 판단\n- **키워드 전용을 기본으로**: 불리언 플래그·옵션(timeout, strict)은 * 뒤에 둬서 f(x, True) 같은 의미 불명 호출을 막는다.\n- **위치 전용은 라이브러리 경계에서**: 이름을 바꿀 가능성이 있거나 이름이 의미 없는 인자에 쓴다.\n- ***args/**kwargs 남용 주의**: 서명이 사라져 IDE·타입 검사·문서가 무력화된다. 전달용이면 ParamSpec(PEP 612, 3.10)으로 타입을 보존한다.\n- **호출 비용**: 작은 함수를 수백만 번 부르는 핫 루프는 내장 함수·컴프리헨션·벡터화로 호출 횟수 자체를 줄이는 것이 효과적이다. 측정 없이 인라인하지 말 것.\n- 기본값에 now()·[]·{} 같은 \"그때그때 달라야 할 값\"을 두지 않는다.\n\n## 6. 버전별 변화·최신 동향\n- 3.0 키워드 전용(PEP 3102), 3.5 다중 언패킹(PEP 448), 3.8 위치 전용(PEP 570)과 vectorcall(PEP 590)\n- 3.11 파이썬→파이썬 호출 인라인 처리, 적응형 특수화(PEP 659)로 호출 경로 단축\n- 3.13 함수의 __code__에 종류(일반·제너레이터·코루틴 등)가 다른 코드 객체를 대입하는 것 폐기 예정(gh-81137)\n- 3.14 어노테이션 지연 평가(PEP 649·749): def 실행 시 어노테이션을 평가하지 않고 __annotate__ 함수로 보관\n\n> 기술사 포인트: \"call by value냐 reference냐\"는 함정 질문이다. 이름 바인딩 모델(call by sharing)로 정의하고, 재바인딩과 내부 변경을 대비시킨 뒤, 기본값이 def 시점에 평가된다는 사실로 가변 기본값 함정을 원리로 설명하면 깊이가 드러난다.",
 "sum": "파이썬 함수는 코드 객체에 전역·기본값·클로저를 묶은 일급 객체이고, 인자는 call by sharing으로 전달되어 재바인딩은 숨겨지고 내부 변경은 공유된다. 기본값은 def 실행 시 한 번 평가되므로 가변 기본값은 None 센티넬로 대체한다. 위치 전용(/)·키워드 전용(*)은 API의 이름 계약과 호출 명확성을 설계하는 도구다.",
 "essay": {
  "q": "파이썬 함수의 인자 전달 메커니즘에 대하여 가. call by sharing의 정의와 call by value·reference와의 차이 나. 가변 기본값 문제의 원인을 함수 객체 구조로 설명 다. 위치 전용·키워드 전용 매개변수를 활용한 API 설계 원칙을 논하시오.",
  "intro": "def는 실행문이며 함수는 코드 객체와 실행 환경을 묶은 일급 객체라는 점에서 출발한다.",
  "body": [
   "가. 호출 = 매개변수 이름에 인자 객체를 바인딩, 재바인딩과 내부 변경의 차이, 불변 객체는 값 전달처럼 보이는 이유",
   "나. __code__·__defaults__·__kwdefaults__ 구조, 기본값의 def 시점 1회 평가, None/센티넬 패턴",
   "다. 매개변수 5종류(PEP 570·3102)와 바인딩 순서, 키워드 전용 플래그·위치 전용 이름 비공개·**kwargs 충돌 회피",
   "호출 비용과 vectorcall(PEP 590)·3.11 인라인 호출, *args 남용 대신 ParamSpec"
  ],
  "concl": "함수 서명은 공개 계약이므로 키워드 전용을 기본으로, 위치 전용은 이름 변경 자유가 필요한 곳에 쓰는 것이 장기 호환성에 유리하다.",
  "kw": [
   "call by sharing",
   "이름 바인딩",
   "__defaults__",
   "가변 기본값",
   "센티넬",
   "위치 전용",
   "키워드 전용",
   "PEP 570",
   "vectorcall"
  ]
 },
 "rel": [
  "lc-object",
  "lc-scope",
  "lc-decorator"
 ]
},
{
 "id": "lc-scope",
 "s": "lc",
 "area": "함수와 스코프",
 "title": "스코프·클로저·이름 해석",
 "kw": [
  "LEGB",
  "UnboundLocalError",
  "global",
  "nonlocal",
  "클로저",
  "셀 객체",
  "늦은 바인딩",
  "PEP 709"
 ],
 "cues": [
  [
   "LEGB 규칙이란? 그리고 무엇이 \"정적\"이고 무엇이 \"동적\"인가?",
   "이름 조회 순서 Local → Enclosing(바깥 함수) → Global(모듈) → Built-in. 어떤 이름이 지역/자유/전역인지는 컴파일 시점에 정적으로 결정되고(렉시컬 스코프), 실제 값은 실행 시점에 찾는다. 전역·내장 조회만 실행 시 dict 조회이고, 지역은 배열 인덱스(빠른 지역 변수), 자유 변수는 셀을 통해 읽는다."
  ],
  [
   "함수 안에서 전역 x를 출력한 뒤 x = 2를 하면 왜 UnboundLocalError가 나는가?",
   "컴파일러가 함수 본문 어디든 x에 대입이 있으면 x를 그 함수 전체의 지역 변수로 판정하기 때문이다. 따라서 print(x)는 아직 값이 없는 지역 x를 읽게 되어 UnboundLocalError(NameError 하위)가 난다. 전역을 고치려면 global x, 바깥 함수 변수면 nonlocal x를 선언한다."
  ],
  [
   "클로저는 내부적으로 어떻게 구현되는가?",
   "바깥 함수에서 안쪽 함수가 참조하는 변수는 셀 객체(cell)에 담긴다(co_cellvars). 안쪽 함수는 그 셀을 __closure__ 튜플로 보유하고(co_freevars), 바깥 함수가 끝나도 셀이 살아 있어 값을 읽고 nonlocal로 쓸 수 있다. 값이 아니라 \"변수(셀)\"를 캡처하므로 나중에 바뀐 값이 보인다."
  ],
  [
   "for 루프에서 만든 lambda들이 모두 마지막 값을 반환하는 이유와 해법은?",
   "늦은 바인딩(late binding): 클로저는 i의 값이 아니라 i를 담은 하나의 셀을 공유하고, 호출 시점에 셀을 읽으므로 루프가 끝난 뒤의 마지막 값이 보인다. 해법은 ① 기본값으로 즉시 바인딩 lambda i=i: i ② functools.partial ③ 팩토리 함수로 새 스코프를 만드는 것."
  ],
  [
   "클래스 본문 스코프는 함수 스코프와 무엇이 다른가?",
   "클래스 본문은 실행 중 이름공간 dict를 쓰는 블록이지만, 그 안에 정의된 함수·컴프리헨션·람다의 Enclosing 스코프가 되지 않는다. 그래서 메서드에서 클래스 변수는 self.x나 Cls.x로 접근해야 하고, 클래스 본문의 컴프리헨션도 클래스 변수를 볼 수 없다(가장 바깥 iterable 식만 예외). 3.12의 PEP 709 인라인 이후에도 이 의미는 유지된다."
  ],
  [
   "PEP 709(3.12)와 PEP 667(3.13)은 스코프에 어떤 영향을 줬나?",
   "PEP 709는 리스트·딕셔너리·셋 컴프리헨션을 별도 함수 호출 없이 인라인해 최대 약 2배 빨라졌고, 트레이스백에 별도 프레임이 안 보이는 등 일부 관찰 가능한 차이가 생겼다(제너레이터 표현식은 제외). 3.12에서 모듈·클래스 스코프 컴프리헨션의 locals()가 바깥 변수를 포함하던 차이는 3.13 PEP 667에서 되돌려졌고, 함수 등 최적화 스코프의 locals()는 호출마다 독립 스냅샷, frame.f_locals는 write-through 프록시가 됐다."
  ]
 ],
 "notes": "## 1. 개념: 렉시컬 스코프와 LEGB\n- 스코프는 \"이름이 어떤 바인딩을 가리키는가\"를 정하는 규칙이다. 파이썬은 **렉시컬(정적) 스코프**: 소스 코드의 중첩 구조로 결정되고, 호출 경로와 무관하다.\n- 조회 순서는 **L**ocal → **E**nclosing → **G**lobal → **B**uilt-in. 단, 어느 범주인지는 컴파일러가 미리 정한다.\n\n| 범주 | 판정 기준(컴파일 시) | 실행 시 접근 방식 | 쓰기 |\n|---|---|---|---|\n| 지역(fast local) | 함수 안 대입·매개변수·for 대상·import·def | 프레임 배열 인덱스(LOAD_FAST 계열) | 그냥 대입 |\n| 셀/자유 변수 | 안쪽 함수가 참조하는 바깥 지역 | 셀 객체 경유(LOAD_DEREF) | nonlocal 필요 |\n| 전역 | 어디에도 대입 없거나 global 선언 | 모듈 dict 조회 | global 필요 |\n| 내장 | 전역에도 없을 때 | builtins dict 조회 | 섀도잉만 가능 |\n\n## 2. 동작 원리: 컴파일 시점의 지역 판정\n- 심볼 테이블 단계에서 함수 본문 어디든 대입이 있으면 그 이름은 함수 전체에서 지역이다. 실행 순서와 무관하다. 그래서 \"위에서 읽고 아래에서 대입\"하면 UnboundLocalError가 난다.\n\n~~~python\nx = 1\ndef f():\n    print(x)        # 컴파일러는 x를 지역으로 판정\n    x = 2\ntry:\n    f()\nexcept UnboundLocalError as e:\n    print(type(e).__name__, '-', e)\n# → UnboundLocalError - cannot access local variable 'x' where it is not associated with a value\nprint(issubclass(UnboundLocalError, NameError))   # → True\nprint(f.__code__.co_varnames)                     # → ('x',)\n\ndef g():\n    global x\n    x += 1\ng(); print(x)                                     # → 2\n\ndef counter():\n    n = 0\n    def inc():\n        nonlocal n      # 바깥 함수의 n(셀)에 쓰기\n        n += 1\n        return n\n    return inc\nc = counter()\nprint(c(), c(), c())                              # → 1 2 3\nprint(counter.__code__.co_cellvars, c.__code__.co_freevars)  # → ('n',) ('n',)\nprint(c.__closure__[0].cell_contents)             # → 3\n~~~\n- 메시지 문구 \"cannot access local variable ...\"는 3.11~3.14에서 동일함을 실행해 확인했다. 그 이전 버전은 \"local variable 'x' referenced before assignment\" 형태였고, bpo-17792(2021년 6월 병합, 3.11 개발 주기)에서 지금 문구로 바뀌었다.\n\n## 3. 클로저와 셀 객체\n- 바깥 함수의 지역 중 안쪽 함수가 쓰는 것은 프레임 배열 대신 **셀 객체**에 둔다. 안쪽 함수 객체는 셀 튜플(__closure__)을 들고 다니므로 바깥 프레임이 사라져도 값이 살아 있다.\n- 캡처 대상은 \"값\"이 아니라 \"변수(셀)\"다. 이것이 늦은 바인딩의 원인이다.\n\n~~~python\nfs = [lambda: i for i in range(3)]\nprint([f() for f in fs])                 # → [2, 2, 2]  (셀 하나를 공유)\nprint(fs[0].__closure__[0] is fs[2].__closure__[0])   # → True\n\nfs = [lambda i=i: i for i in range(3)]   # 기본값으로 즉시 바인딩\nprint([f() for f in fs])                 # → [0, 1, 2]\n\nfrom functools import partial\ndef ident(v): return v\nfs = [partial(ident, i) for i in range(3)]\nprint([f() for f in fs])                 # → [0, 1, 2]\n\ndef make(i):                             # 팩토리 = 호출마다 새 셀\n    return lambda: i\nfs = [make(i) for i in range(3)]\nprint([f() for f in fs])                 # → [0, 1, 2]\n~~~\n- 같은 문제는 스레드·콜백 등록(button.on_click(lambda: handle(i)))에서 실제 버그로 자주 나타난다.\n\n## 4. 클래스 본문 스코프의 특수성\n- 클래스 본문은 실행되는 블록이고 그 이름공간은 나중에 클래스 __dict__가 된다. 그러나 **안쪽 함수의 Enclosing 스코프가 되지 않는다**. 메서드가 클래스 변수를 맨이름으로 못 보는 이유다.\n- 클래스 본문 컴프리헨션도 같은 규칙: 가장 바깥 iterable 식만 클래스 스코프에서 평가되고, 나머지는 못 본다.\n\n~~~python\nclass Config:\n    base = 10\n    sizes = [i for i in range(base)]          # 바깥 iterable은 클래스 스코프에서 평가 → OK\n    try:\n        scaled = [base * i for i in range(3)] # 본문에서는 base 안 보임\n    except NameError as e:\n        err = str(e)\n    def get(self):\n        return Config.base                    # 맨이름 base는 전역으로 조회됨\nprint(len(Config.sizes), Config.err)          # → 10 name 'base' is not defined\nprint(Config().get())                         # → 10\n~~~\n- 3.12 PEP 709로 컴프리헨션이 인라인됐지만 위 의미는 그대로 유지됐다(3.11~3.14에서 같은 결과 확인). 3.12 PEP 695의 타입 매개변수용 **어노테이션 스코프**는 예외적으로 클래스 본문의 이름을 볼 수 있는 특수 스코프다.\n\n## 5. 함정·설계 판단\n- global은 모듈 상태를 숨은 입력으로 만든다. 설정은 인자·객체 속성으로 전달하고, 정말 모듈 수준 상태가 필요하면 명시적 객체(레지스트리)로 감싼다.\n- nonlocal 클로저는 가벼운 상태(카운터, 메모)에 적합. 상태가 2개 이상이거나 메서드가 늘면 클래스로 바꾼다.\n- list·dict 같은 내장 이름을 지역 변수로 섀도잉하면 같은 함수 안에서 내장을 못 쓴다. 린터(ruff A 규칙)로 잡는다.\n- exec/eval이 함수 지역 변수를 바꾸리라 기대하지 말 것. 3.13부터 최적화 스코프의 locals()는 독립 스냅샷이다(PEP 667). 명시적 이름공간 dict를 넘긴다.\n\n## 6. 버전별 변화·최신 동향\n- 3.0 nonlocal(PEP 3104), 3.11 UnboundLocalError 메시지 개선(bpo-17792)\n- 3.12 PEP 709 컴프리헨션 인라인(리스트·딕셔너리·셋, 제너레이터 표현식 제외), PEP 695 어노테이션 스코프\n- 3.13 PEP 667: 함수·제너레이터·컴프리헨션의 locals()는 호출마다 독립 스냅샷, frame.f_locals는 write-through 프록시. 3.12에서 모듈·클래스 컴프리헨션의 locals()가 바깥 변수를 포함하던 동작은 되돌림. except 블록의 global 선언 허용(gh-111123)\n- 3.14 PEP 649·749 어노테이션 지연 평가로 어노테이션도 __annotate__ 함수 스코프에서 평가\n\n> 기술사 포인트: 스코프 문제는 \"컴파일 시 범주 판정 + 실행 시 값 조회\"의 2단계로 설명하라. UnboundLocalError·늦은 바인딩·클래스 본문 가시성이 모두 이 한 원리에서 나온다는 것을 보이면 암기가 아니라 이해로 읽힌다.",
 "sum": "파이썬은 렉시컬 스코프로, 이름의 범주(지역·자유·전역·내장)는 컴파일 시 결정되고 값은 실행 시 LEGB 순으로 찾는다. 함수 어디든 대입이 있으면 지역이 되어 UnboundLocalError가 나며, 클로저는 값이 아닌 셀을 캡처해 늦은 바인딩이 생긴다. 클래스 본문은 안쪽 스코프의 Enclosing이 되지 않고, 3.12 PEP 709·3.13 PEP 667이 컴프리헨션과 locals() 동작을 정비했다.",
 "essay": {
  "q": "파이썬의 이름 해석과 클로저에 대하여 가. LEGB 규칙과 컴파일 시점 범주 판정 나. 클로저의 셀 기반 구현과 늦은 바인딩 문제 및 해법 다. 클래스 본문 스코프의 특수성과 3.12~3.13의 관련 변경(PEP 709, 667)을 설명하시오.",
  "intro": "렉시컬 스코프는 이름의 의미를 소스 구조로 고정해 코드 추론을 가능하게 한다.",
  "body": [
   "가. LEGB 순서, 심볼 테이블의 지역 판정, fast local·셀·전역 dict 조회 비교, UnboundLocalError 원리, global/nonlocal",
   "나. co_cellvars·co_freevars·__closure__, 변수(셀) 캡처, 루프 lambda 문제와 기본값·partial·팩토리 해법",
   "다. 클래스 본문은 Enclosing 아님, 메서드·컴프리헨션 가시성, PEP 695 어노테이션 스코프",
   "PEP 709 인라인 컴프리헨션과 관찰 가능한 차이, PEP 667 locals() 스냅샷·f_locals 프록시"
  ],
  "concl": "상태 공유는 global보다 명시적 인자·객체로, 가벼운 상태만 클로저로 두는 것이 테스트성과 동시성 안전에 유리하다.",
  "kw": [
   "LEGB",
   "렉시컬 스코프",
   "UnboundLocalError",
   "nonlocal",
   "셀 객체",
   "__closure__",
   "늦은 바인딩",
   "PEP 709",
   "PEP 667"
  ]
 },
 "rel": [
  "lc-func",
  "lc-decorator",
  "lc-comprehension"
 ]
},
{
 "id": "lc-decorator",
 "s": "lc",
 "area": "함수와 스코프",
 "title": "데코레이터",
 "kw": [
  "@ 구문 설탕",
  "functools.wraps",
  "__wrapped__",
  "인자 받는 데코레이터",
  "클래스 데코레이터",
  "적층 순서",
  "ParamSpec"
 ],
 "cues": [
  [
   "데코레이터의 정의를 한 줄로, 그리고 @deco가 실제로 하는 일은?",
   "함수(또는 클래스)를 받아 같은 이름에 바인딩할 객체를 돌려주는 호출 가능 객체다. @deco def f(): ...는 def 실행 직후 f = deco(f)를 하는 구문 설탕이며, 정의(임포트) 시점에 한 번 실행된다. 3.9 PEP 614부터 @ 뒤에 임의의 식을 쓸 수 있다."
  ],
  [
   "functools.wraps를 쓰지 않으면 어떤 문제가 생기나?",
   "반환된 wrapper가 원래 함수를 대체하므로 __name__·__qualname__·__doc__·__module__·어노테이션 정보가 wrapper의 것으로 바뀐다. 로그·트레이스백·문서·pickle(정규 이름으로 찾음)이 깨지고, inspect.signature가 원래 서명을 못 보여준다. wraps는 이 속성들을 복사하고 __dict__를 갱신하며 __wrapped__로 원본을 가리켜 inspect.unwrap·signature가 따라가게 한다."
  ],
  [
   "인자를 받는 데코레이터는 왜 3중 중첩이 되나?",
   "@retry(times=3)는 먼저 retry(times=3)를 호출해 \"진짜 데코레이터\"를 얻고, 그것을 함수에 적용한다. 그래서 ① 설정을 받는 팩토리 ② 함수를 받는 데코레이터 ③ 호출을 가로채는 wrapper의 세 층이 생긴다. 설정은 클로저로 wrapper에 전달된다."
  ],
  [
   "@a @b def f()의 적용 순서와 호출 순서는?",
   "적용은 아래에서 위로: f = a(b(f)). 즉 b가 먼저 감싸고 a가 바깥을 감싼다. 호출 시에는 바깥인 a의 wrapper 앞부분이 먼저 실행되고, b, 원본 순으로 들어갔다가 역순으로 나온다(양파 구조). 캐시와 타이밍처럼 순서에 따라 의미가 달라지므로(캐시 바깥 타이밍은 캐시 적중까지 잰다) 의도를 정해야 한다."
  ],
  [
   "클래스 기반 데코레이터와 클래스 데코레이터의 차이는?",
   "클래스 기반 데코레이터는 __call__을 가진 클래스로 함수를 감싸는 것(인스턴스가 wrapper, 상태 보관에 유리). 단, 메서드에 쓰려면 __get__을 구현해야 self가 바인딩된다. 클래스 데코레이터는 클래스 자체를 받아 수정하거나 등록하는 것(@dataclass, 레지스트리)으로, 메타클래스보다 가볍고 상속되지 않는다는 차이가 있다."
  ],
  [
   "데코레이터에서 원래 함수의 타입 서명을 보존하는 방법은?",
   "typing.ParamSpec(PEP 612, 3.10)과 TypeVar로 Callable[P, R] -> Callable[P, R]을 선언하고 wrapper를 (*args: P.args, **kwargs: P.kwargs)로 쓴다. 3.12부터는 PEP 695 문법 def deco[**P, R](f: Callable[P, R]) -> Callable[P, R]로 더 간결하다. 인자를 추가·제거하는 데코레이터는 Concatenate를 쓴다."
  ]
 ],
 "notes": "## 1. 개념: 함수를 받아 함수를 돌려주는 함수\n- 데코레이터는 고차 함수 + 이름 재바인딩이다. @deco 다음의 def는 다음과 정확히 같다(정의 시점에 1회 실행).\n\n~~~text\n@deco                    def f(): ...\ndef f(): ...      ==     f = deco(f)\n~~~\n- 데코레이터는 횡단 관심사(로깅, 캐시, 재시도, 권한, 계측)를 본 로직에서 분리한다. GoF의 데코레이터 패턴과 의도는 비슷하지만, 파이썬의 것은 \"정의 시점의 함수 변환\"이라는 점이 다르다.\n\n## 2. 동작 원리와 functools.wraps\n- wrapper는 클로저로 원본 함수를 잡고 있다. 원본의 메타데이터를 옮기지 않으면 바깥에서는 wrapper만 보인다.\n\n~~~python\nimport functools, inspect\n\ndef plain(func):\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs)\n    return wrapper\n\ndef proper(func):\n    @functools.wraps(func)\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs)\n    return wrapper\n\n@plain\ndef area(w: float, h: float = 1.0) -> float:\n    'Return w*h.'\n    return w * h\n\n@proper\ndef area2(w: float, h: float = 1.0) -> float:\n    'Return w*h.'\n    return w * h\n\nprint(area.__name__, area.__doc__)        # → wrapper None\nprint(area2.__name__, area2.__doc__)      # → area2 Return w*h.\nprint(inspect.signature(area))            # → (*args, **kwargs)\nprint(inspect.signature(area2))           # → (w: float, h: float = 1.0) -> float\nprint(area2.__wrapped__(2, 3), inspect.unwrap(area2) is area2.__wrapped__)  # → 6 True\n~~~\n- wraps는 update_wrapper의 편의 함수다. WRAPPER_ASSIGNMENTS(__module__, __name__, __qualname__, __doc__, 어노테이션 관련, __type_params__)를 복사하고 __dict__를 갱신하며 __wrapped__를 단다. inspect.signature는 __wrapped__를 따라가므로 서명이 복원된다.\n\n## 3. 인자 받는 데코레이터와 적층 순서\n| 형태 | 구조 | 쓰임 |\n|---|---|---|\n| 단순 | deco(func) → wrapper | 로깅, 타이밍 |\n| 인자 받는 | factory(cfg) → deco(func) → wrapper | 재시도 횟수, 권한 이름 |\n| 클래스 기반 | Cls(func) 인스턴스의 __call__ | 호출 횟수 등 상태 보관 |\n| 클래스 데코레이터 | deco(cls) → cls | 등록, 메서드 주입, @dataclass |\n| 표준 제공 | functools.cache, lru_cache, property, classmethod | 메모이제이션, 디스크립터 |\n\n~~~python\nimport functools\n\ndef retry(times=3, exceptions=(Exception,)):         # ① 설정 팩토리\n    def deco(func):                                  # ② 진짜 데코레이터\n        @functools.wraps(func)\n        def wrapper(*args, **kwargs):                # ③ 호출 가로채기\n            for attempt in range(1, times + 1):\n                try:\n                    return func(*args, **kwargs)\n                except exceptions as e:\n                    print(f'  시도 {attempt} 실패: {e}')\n                    if attempt == times:\n                        raise\n        return wrapper\n    return deco\n\ncalls = {'n': 0}\n@retry(times=3, exceptions=(ConnectionError,))\ndef fetch():\n    calls['n'] += 1\n    if calls['n'] < 3:\n        raise ConnectionError('timeout')\n    return 'ok'\nprint(fetch())          # → (시도 1·2 실패 출력 후) ok\n\ndef tag(name):\n    def deco(func):\n        @functools.wraps(func)\n        def wrapper():\n            print('enter', name)\n            r = func()\n            print('exit', name)\n            return r\n        return wrapper\n    return deco\n\n@tag('A')               # 바깥(나중에 적용)\n@tag('B')               # 안쪽(먼저 적용)  ⇒ f = A(B(f))\ndef f():\n    print('body')\nf()                     # → enter A, enter B, body, exit B, exit A\n~~~\n\n## 4. 클래스 기반 데코레이터·클래스 데코레이터\n~~~python\nimport functools\n\nclass CountCalls:\n    def __init__(self, func):\n        functools.update_wrapper(self, func)\n        self.func, self.count = func, 0\n    def __call__(self, *args, **kwargs):\n        self.count += 1\n        return self.func(*args, **kwargs)\n    def __get__(self, obj, objtype=None):            # 메서드에도 쓰려면 필요\n        return self if obj is None else functools.partial(self.__call__, obj)\n\nREGISTRY = {}\ndef register(cls):                                    # 클래스 데코레이터\n    REGISTRY[cls.__name__.lower()] = cls\n    return cls\n\n@register\nclass Greeter:\n    @CountCalls\n    def hello(self, who):\n        return f'hi {who}'\n\ng = REGISTRY['greeter']()\nprint(g.hello('a'), g.hello('b'))     # → hi a hi b\nprint(Greeter.hello.count, Greeter.hello.__name__)   # → 2 hello\n~~~\n- __get__이 없으면 CountCalls 인스턴스는 디스크립터가 아니어서 g.hello가 self를 받지 못한다(함수 객체가 메서드가 되는 원리 = 비데이터 디스크립터).\n\n## 5. 타입 보존과 최신 문법\n~~~python\n# Python 3.14\nimport functools\nfrom collections.abc import Callable\n\ndef logged[**P, R] (func: Callable[P, R]) -> Callable[P, R]:   # PEP 695(3.12)+PEP 612\n    @functools.wraps(func)\n    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:\n        print('call', func.__name__, args, kwargs)\n        return func(*args, **kwargs)\n    return wrapper\n\n@logged\ndef scale(x: int, *, k: int = 2) -> int:\n    return x * k\nprint(scale(3, k=4))                       # → call scale (3,) {'k': 4} 다음 줄에 12\nprint(logged.__type_params__)              # → (P, R)\nprint(functools.WRAPPER_ASSIGNMENTS)\n# → ('__module__', '__name__', '__qualname__', '__doc__', '__annotate__', '__type_params__')\n~~~\n- 3.12~3.13의 WRAPPER_ASSIGNMENTS는 __annotations__를 복사했지만, 3.14.6에서는 위처럼 __annotate__를 복사한다(PEP 649 지연 평가에 맞춘 변경, 이 컨테이너에서 실행 확인. 라이브러리 문서의 해당 항목 표기는 확인 필요).\n\n## 6. 함정·설계 판단\n- 데코레이터 본문은 **임포트 시점**에 실행된다. 무거운 초기화·I/O를 넣으면 임포트가 느려지고 테스트에서 부작용이 생긴다.\n- 캐시 데코레이터는 인자가 해시 가능해야 하고, 메서드에 쓰면 self를 키로 잡아 인스턴스가 해제되지 않을 수 있다.\n- 재시도는 멱등 연산에만, 예외 종류를 좁혀서. 무한 재시도·지수 백오프 없는 재시도는 장애를 증폭한다.\n- 데코레이터가 3겹 이상 쌓이면 동작 추적이 어렵다. 순서 의존성이 있으면 주석으로 명시하거나 하나로 합친다.\n\n## 7. 버전별 변화·최신 동향\n- 2.4 함수 데코레이터(PEP 318), 3.0 클래스 데코레이터(PEP 3129), 3.9 임의 식 허용(PEP 614)\n- 3.10 ParamSpec·Concatenate(PEP 612), 3.12 PEP 695 타입 매개변수 문법과 wraps의 __type_params__ 복사\n- 3.14 어노테이션 지연 평가(PEP 649·749) — wraps는 __annotate__를 넘겨 어노테이션을 늦게 평가하도록 함\n\n> 기술사 포인트: \"f = deco(f)\" 등가식으로 정의하고, 정의 시점 실행·클로저·wraps(__wrapped__)·적층 순서를 원리로 설명한 뒤 재시도·캐시의 설계 위험(멱등성, 메모리)을 짚으면 실무 깊이가 드러난다.",
 "sum": "데코레이터는 정의 시점에 f = deco(f)를 수행하는 고차 함수로, 횡단 관심사를 분리한다. functools.wraps로 이름·문서·서명 정보와 __wrapped__를 보존해야 하며, 인자 받는 데코레이터는 팩토리·데코레이터·wrapper 3층 구조다. 적층은 아래부터 적용되고, 타입 보존은 ParamSpec(3.10)·PEP 695(3.12)로 한다.",
 "essay": {
  "q": "파이썬 데코레이터에 대하여 가. 동작 원리(구문 설탕, 실행 시점, 클로저) 나. functools.wraps의 필요성과 인자 받는 데코레이터 구조 다. 재시도·캐시 데코레이터 설계 시 고려사항과 타입 보존 방법을 논하시오.",
  "intro": "데코레이터는 일급 함수와 클로저를 이용해 횡단 관심사를 선언적으로 붙이는 메커니즘이다.",
  "body": [
   "가. @deco ≡ f = deco(f), 정의·임포트 시점 1회 실행, wrapper의 클로저 캡처, PEP 614",
   "나. 메타데이터 소실 문제, update_wrapper·WRAPPER_ASSIGNMENTS·__wrapped__·inspect.signature, 3중 중첩, 적층 순서 a(b(f))",
   "다. 재시도의 멱등성·예외 범위·백오프, 캐시의 해시 가능성·메모리 누수(self), 클래스 기반은 __get__ 필요",
   "ParamSpec(PEP 612)·Concatenate·PEP 695 문법으로 서명 보존"
  ],
  "concl": "데코레이터는 짧은 횡단 로직에 한정하고, 순서 의존과 부작용을 문서화할 때 유지보수성을 해치지 않는다.",
  "kw": [
   "구문 설탕",
   "임포트 시점",
   "클로저",
   "functools.wraps",
   "__wrapped__",
   "적층 순서",
   "멱등",
   "ParamSpec",
   "PEP 612"
  ]
 },
 "rel": [
  "lc-scope",
  "lc-functional",
  "eg-typing-adv"
 ]
},
{
 "id": "lc-functional",
 "s": "lc",
 "area": "함수와 스코프",
 "title": "함수형 프로그래밍 도구",
 "kw": [
  "lambda",
  "map/filter",
  "functools.reduce",
  "partial",
  "lru_cache",
  "singledispatch",
  "operator",
  "꼬리 재귀"
 ],
 "cues": [
  [
   "lambda의 한계와 언제 def를 써야 하나?",
   "lambda는 단일 식만 담을 수 있어 문장(대입·try·여러 줄)이 불가하고, 이름이 <lambda>로 남아 트레이스백·프로파일·피클에 불리하다. 정렬 키·짧은 콜백처럼 즉석 1회용에만 쓰고, 이름을 붙여 재사용하거나(x = lambda ...는 PEP 8에서 비권장) 두 줄 이상이 필요하면 def를 쓴다."
  ],
  [
   "map/filter와 컴프리헨션 중 무엇을 고르나?",
   "이미 있는 함수(특히 내장·C 함수)를 적용할 땐 map(str, xs)가 간결하고 빠를 수 있고, lambda를 새로 만들어야 하면 컴프리헨션이 더 읽기 쉽고 보통 더 빠르다(lambda 호출 비용). map·filter는 지연 이터레이터를 반환하고 컴프리헨션은 즉시 리스트를 만든다(지연이 필요하면 제너레이터 표현식). 3.14부터 map에 strict=True가 있다."
  ],
  [
   "lru_cache와 cache, cached_property의 차이는?",
   "lru_cache(maxsize=128)는 최근 사용 순으로 개수를 제한하는 메모이제이션(인자는 해시 가능해야 함, cache_info로 적중률 확인), cache(3.9)는 lru_cache(maxsize=None)와 같은 무제한 캐시로 더 빠르다. cached_property(3.8)는 인스턴스 속성으로 처음 한 번 계산해 인스턴스 __dict__에 저장하며, __slots__만 있는 클래스엔 못 쓰고 3.12부터 내부 락이 제거됐다."
  ],
  [
   "functools.singledispatch는 무엇을 해결하나?",
   "첫 번째 인자의 타입에 따라 구현을 고르는 단일 디스패치 제네릭 함수다. if isinstance 사슬 대신 @f.register로 타입별 구현을 바깥(다른 모듈)에서도 추가할 수 있어 개방-폐쇄 원칙을 지킨다. MRO를 따라 가장 가까운 등록 타입을 찾고, 3.7부터 어노테이션으로 등록, 3.11부터 Union 지원, 메서드용은 singledispatchmethod(3.8)."
  ],
  [
   "partial의 용도와 3.14의 Placeholder는?",
   "partial(f, *args, **kw)는 일부 인자를 미리 고정한 새 호출 가능 객체를 만든다(늦은 바인딩 회피, 콜백 어댑터, 정렬 키). 고정할 수 있는 것은 앞쪽 위치 인자뿐이었는데, 3.14의 functools.Placeholder로 중간 자리를 비워 두고 뒤쪽 위치 인자를 고정할 수 있다. 또 3.14부터 partial은 메서드 디스크립터라 클래스 속성으로 두면 self가 바인딩된다(3.13은 FutureWarning)."
  ],
  [
   "파이썬이 \"함수형 언어\"가 아니라고 하는 이유는?",
   "① 꼬리 호출 최적화(TCO)가 없어 깊은 재귀는 재귀 한도(기본 1000)에 걸려 RecursionError가 난다 — 귀도 반 로섬은 트레이스백 보존을 이유로 TCO를 거부했다 ② 기본 자료구조가 가변이다 ③ lambda가 단일 식으로 제한된다. 대신 일급 함수·클로저·이터레이터·functools/itertools/operator로 함수형 \"스타일\"을 지원하는 다중 패러다임 언어다. 3.14의 꼬리 호출 인터프리터는 C 수준 구현 기법이지 파이썬 함수 TCO가 아니다."
  ]
 ],
 "notes": "## 1. 개념: 파이썬의 함수형 스타일\n- 함수형의 핵심 아이디어는 **순수 함수**(같은 입력 → 같은 출력, 부작용 없음), **불변성**, **함수 합성**, **고차 함수**다. 파이썬은 이를 강제하지 않지만 일급 함수·클로저·지연 이터레이터와 functools·itertools·operator 모듈로 지원한다.\n- 실무 가치: 순수 함수는 테스트·캐시·병렬화가 쉽다. 파이썬에서는 \"데이터 변환 파이프라인을 작은 순수 함수로\" 쓰는 정도가 균형점이다.\n\n## 2. 도구 지도\n| 도구 | 역할 | 도입·변화 |\n|---|---|---|\n| lambda | 단일 식 익명 함수 | 처음부터 |\n| map / filter | 지연 변환·선택(이터레이터 반환) | 3.0부터 이터레이터, 3.14 map(strict=) |\n| functools.reduce | 누적 접기 | 3.0에 내장에서 functools로 이동, 3.14 initial 키워드 |\n| functools.partial | 인자 고정 | 3.14 Placeholder, 메서드 디스크립터화 |\n| lru_cache / cache | 메모이제이션 | 3.2 / 3.9 |\n| cached_property | 인스턴스별 지연 계산 속성 | 3.8, 3.12 락 제거 |\n| singledispatch | 타입별 디스패치 | 3.4, 3.7 어노테이션, 3.11 Union |\n| total_ordering | 비교 메서드 자동 보완 | 3.2 |\n| operator | 연산자의 함수판(itemgetter, attrgetter, methodcaller) | 3.14 is_none·is_not_none |\n\n## 3. map·filter·reduce vs 컴프리헨션\n~~~python\nfrom functools import reduce\nimport operator\n\nnums = [3, 1, 4, 1, 5, 9, 2, 6]\nm = map(str, nums)                        # 지연: 아직 계산 안 함\nprint(type(m).__name__, list(m), list(m)) # → map ['3', '1', '4', '1', '5', '9', '2', '6'] []\n\nevens_sq = [n * n for n in nums if n % 2 == 0]           # 읽기 쉬움\nsame = list(map(lambda n: n * n, filter(lambda n: n % 2 == 0, nums)))\nassert evens_sq == same\nprint(evens_sq)                           # → [16, 4, 36]\n\nprint(reduce(operator.mul, nums, 1))      # → 6480\nprint(sum(nums), max(nums))               # → 31 9  (전용 내장이 있으면 reduce보다 그것)\n\ncompose = lambda *fs: reduce(lambda f, g: lambda x: g(f(x)), fs)\npipeline = compose(str.strip, str.lower, lambda s: s.replace(' ', '-'))\nprint(pipeline('  Hello World '))        # → hello-world\n~~~\n- list(m)을 두 번 부르면 두 번째는 빈 리스트: map은 1회용 이터레이터다(lc-iter 참고).\n- reduce가 functools로 밀려난 이유는 귀도가 \"명시적 루프가 대부분 더 읽기 쉽다\"고 봤기 때문이다. sum·max·any·all·math.prod처럼 전용 함수가 있으면 그것을 쓴다.\n\n## 4. 캐시·디스패치·비교 보완\n~~~python\nfrom functools import lru_cache, cached_property, singledispatch, total_ordering\nfrom operator import itemgetter, attrgetter\n\n@lru_cache(maxsize=None)\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\nprint(fib(80), fib.cache_info())\n# → 23416728348467685 CacheInfo(hits=78, misses=81, maxsize=None, currsize=81)\n\nclass Report:\n    def __init__(self, rows): self.rows = rows\n    @cached_property\n    def total(self):\n        print('  계산 1회')\n        return sum(self.rows)\nr = Report([1, 2, 3])\nprint(r.total, r.total, 'total' in vars(r))   # → (계산 1회 출력 후) 6 6 True\n\n@singledispatch\ndef render(x): return f'obj:{x!r}'\n@render.register\ndef _(x: int): return f'int:{x}'\n@render.register\ndef _(x: list): return '[' + ', '.join(render(i) for i in x) + ']'\nprint(render([1, 'a', True]))    # → [int:1, obj:'a', int:True]  (bool은 int 하위 → MRO로 int 구현)\n\n@total_ordering\nclass Ver:\n    def __init__(self, s): self.t = tuple(map(int, s.split('.')))\n    def __eq__(self, o): return self.t == o.t\n    def __lt__(self, o): return self.t < o.t\nprint(Ver('3.14') >= Ver('3.9'))           # → True  (__ge__ 자동 생성)\n\nrows = [{'n': 'b', 'v': 2}, {'n': 'a', 'v': 2}, {'n': 'c', 'v': 1}]\nprint([r['n'] for r in sorted(rows, key=itemgetter('v', 'n'))])  # → ['c', 'a', 'b']\nprint(attrgetter('real', 'imag')(3 + 4j))  # → (3.0, 4.0)\n~~~\n- 재귀 fib는 캐시 없으면 지수 시간, lru_cache로 각 n을 한 번만 계산해 선형이 된다(misses=81 = 0~80).\n- itemgetter·attrgetter는 C로 구현되어 같은 일을 하는 lambda보다 보통 빠르고, 여러 키를 튜플로 돌려준다.\n\n## 5. 3.14 신규 도구와 재귀 한계\n~~~python\n# Python 3.14\nimport functools, operator, sys\n\nPlaceholder = functools.Placeholder\npow2 = functools.partial(pow, Placeholder, 2)       # 첫 자리 비우고 지수만 고정\nprint([pow2(x) for x in range(5)])                   # → [0, 1, 4, 9, 16]\nprint(functools.reduce(operator.add, [1, 2, 3], initial=10))   # → 16 (initial 키워드, 3.14)\nprint(list(filter(operator.is_not_none, [0, None, '', 3])))     # → [0, '', 3]\ntry:\n    list(map(operator.add, [1, 2], [1, 2, 3], strict=True))\nexcept ValueError as e:\n    print('ValueError:', e)          # → ValueError: map() argument 2 is longer than argument 1\n\ndef depth(n):                        # 꼬리 위치 재귀지만 TCO 없음\n    return 0 if n == 0 else depth(n - 1)\nprint(sys.getrecursionlimit())       # → 1000\ntry:\n    depth(100_000)\nexcept RecursionError as e:\n    print('RecursionError')          # → RecursionError\n~~~\n- 깊은 재귀는 명시적 루프·스택으로 바꾼다. sys.setrecursionlimit을 크게 올리는 것은 C 스택 고갈 위험이 있는 임시방편이다.\n\n## 6. 함정·설계 판단\n- lru_cache를 인스턴스 메서드에 쓰면 self가 키가 되어 인스턴스가 캐시에 붙잡힌다(메모리 누수). 인스턴스 단위면 cached_property나 인스턴스 dict 캐시를 쓴다.\n- 캐시되는 함수는 순수해야 한다. 시간·전역 상태에 의존하면 낡은 값을 돌려준다. 반환값이 가변이면 호출자가 캐시 내부를 오염시킬 수 있다.\n- \"한 줄 map(lambda...)\"보다 컴프리헨션이 파이썬다운 경우가 많다. 함수형 스타일의 목적은 짧음이 아니라 부작용 격리다.\n- 불변 데이터가 필요하면 tuple·frozenset·frozen dataclass, 3.15부터는 내장 frozendict(PEP 814)를 활용한다.\n\n## 7. 버전별 변화·최신 동향\n- 3.8 cached_property·singledispatchmethod, 3.9 cache, 3.11 singledispatch Union, 3.12 cached_property 락 제거\n- 3.13 partial을 메서드로 쓰면 FutureWarning(gh-121027) → 3.14에서 partial이 실제로 메서드 디스크립터가 됨(3.14.6에서 self 바인딩 실행 확인)\n- 3.14 Placeholder(gh-119127), reduce initial 키워드(gh-125916), operator.is_none/is_not_none(gh-115808), map strict(gh-119793). 꼬리 호출 인터프리터는 파이썬 함수 TCO와 무관(공식 문서 명시)\n- 3.15 singledispatchmethod가 디스크립터가 아닌 호출 가능 객체도 지원, frozendict(PEP 814)\n\n> 기술사 포인트: 파이썬은 \"함수형 언어\"가 아니라 \"함수형 도구를 갖춘 다중 패러다임 언어\"라고 정의하고, TCO 부재·가변 기본 자료구조·lambda 제약을 근거로 든 뒤, 순수 함수+캐시+디스패치로 얻는 테스트성·확장성을 실무 이점으로 제시하라.",
 "sum": "파이썬은 TCO가 없고 기본 자료구조가 가변이라 함수형 언어는 아니지만, 일급 함수와 functools·operator·itertools로 함수형 스타일을 지원한다. lambda는 단일 식 1회용, map·filter는 기존 함수 적용 시, 그 외엔 컴프리헨션이 낫다. lru_cache·cache·cached_property·singledispatch·partial은 순수성·해시 가능성·메모리 수명을 고려해 쓰며, 3.14에 Placeholder·map strict 등이 추가됐다.",
 "essay": {
  "q": "파이썬의 함수형 프로그래밍 지원에 대하여 가. 함수형 패러다임의 핵심 개념과 파이썬이 순수 함수형 언어가 아닌 이유 나. functools 주요 도구(partial, lru_cache, singledispatch 등)의 원리와 쓰임 다. 실무 적용 시 주의점과 최신 버전 변화를 서술하시오.",
  "intro": "함수형 스타일의 목적은 부작용을 격리해 추론·테스트·병렬화를 쉽게 하는 데 있다.",
  "body": [
   "가. 순수 함수·불변성·고차 함수·합성, 파이썬의 한계(TCO 부재와 재귀 한도, 가변 자료구조, 단일 식 lambda)",
   "나. map/filter 지연 평가 vs 컴프리헨션, reduce의 위치, partial·Placeholder, lru_cache/cache/cached_property, singledispatch(MRO 기반), total_ordering, operator",
   "다. 캐시의 순수성·해시·메모리 누수(self), 가변 반환값, 가독성 우선 원칙",
   "3.12 cached_property 락 제거, 3.14 Placeholder·reduce initial·map strict·partial 디스크립터, 3.15 frozendict"
  ],
  "concl": "파이썬에서는 함수형을 교리가 아닌 도구로, 순수한 변환 단계와 캐시·디스패치에 선택적으로 적용하는 것이 바람직하다.",
  "kw": [
   "순수 함수",
   "불변성",
   "고차 함수",
   "꼬리 호출 최적화",
   "RecursionError",
   "lru_cache",
   "singledispatch",
   "partial",
   "Placeholder"
  ]
 },
 "rel": [
  "lc-decorator",
  "lc-comprehension",
  "lc-generator"
 ]
},
{
 "id": "lc-iter",
 "s": "lc",
 "area": "이터레이션",
 "title": "이터러블과 이터레이터 프로토콜",
 "kw": [
  "__iter__",
  "__next__",
  "StopIteration",
  "이터러블 vs 이터레이터",
  "1회 소진",
  "__getitem__ 폴백",
  "iter(callable, sentinel)",
  "zip strict"
 ],
 "cues": [
  [
   "이터러블과 이터레이터의 차이를 프로토콜로 설명하면?",
   "이터러블은 __iter__로 \"새\" 이터레이터를 돌려줄 수 있는 객체(list, dict, str, range)이고, 이터레이터는 __next__로 다음 값을 내고 끝나면 StopIteration을 던지며, __iter__가 자기 자신을 반환하는 객체다. 이터러블은 여러 번 순회 가능하고, 이터레이터는 상태(위치)를 가진 1회용 커서다."
  ],
  [
   "for x in obj 문은 내부적으로 어떻게 동작하나?",
   "① it = iter(obj) 호출(타입의 __iter__, 없으면 __getitem__ 폴백) ② 반복해서 x = next(it) ③ StopIteration이 나면 조용히 루프 종료(있으면 else 절 실행). 바이트코드로는 GET_ITER와 FOR_ITER이며, 3.12+에서는 적응형 특수화로 FOR_ITER_LIST·FOR_ITER_RANGE 같은 전용 변형이 쓰인다(3.11에서는 특수화되지 않음, 실행 확인)."
  ],
  [
   "이터레이터를 두 번 순회하면 왜 두 번째가 비어 있나? 실무 함정 예는?",
   "이터레이터는 내부 위치를 진행시키며 되돌릴 수 없기 때문이다. map·filter·zip·제너레이터·파일 객체·csv.reader가 모두 이터레이터라서, 한 번 len 대신 list()로 소비하거나 in 검사(부분 소비)를 하면 이후 루프에서 데이터가 사라진다. 여러 번 필요하면 list로 구체화하거나 이터러블(재순회 가능 컨테이너)을 넘긴다."
  ],
  [
   "__iter__ 없이 __getitem__만 있어도 for가 되는 이유는?",
   "시퀀스 프로토콜 폴백이다. iter()는 __iter__가 없으면 __getitem__을 0부터 1씩 증가시키며 호출하는 이터레이터를 만들고, IndexError가 나면 종료한다. 역사적 호환용 규칙이며, collections.abc.Iterable 검사(isinstance)는 __iter__만 보므로 이런 객체를 이터러블로 판정하지 못한다. 확실한 검사는 iter(obj)를 시도하는 것."
  ],
  [
   "iter(callable, sentinel)의 동작과 쓰임은?",
   "인자 없는 callable을 반복 호출해 값을 내다가 반환값이 sentinel과 같으면(==) 멈추는 이터레이터를 만든다. 대표 용도는 고정 크기 블록 읽기: iter(partial(f.read, 8192), b\"\")로 while True/break 없이 청크 루프를 쓴다. 큐에서 종료 표식까지 꺼내기에도 쓴다."
  ],
  [
   "zip(strict=True)가 필요한 이유는? 그리고 3.14의 map은?",
   "zip은 가장 짧은 이터러블에서 조용히 멈추므로 길이가 다른 데이터를 짝지으면 뒤쪽이 소리 없이 버려진다. 3.10의 strict=True(PEP 618)는 길이가 다르면 ValueError를 던져 데이터 정합성 버그를 드러낸다. 3.14부터 map()에도 같은 strict 키워드가 생겼다. 길이가 다를 때 채워야 하면 itertools.zip_longest."
  ]
 ],
 "notes": "## 1. 개념: 두 개의 프로토콜\n- **이터러블(iterable)**: iter(x)로 이터레이터를 얻을 수 있는 객체. __iter__ 구현(또는 __getitem__ 폴백). 컨테이너는 보통 매번 새 이터레이터를 준다.\n- **이터레이터(iterator)**: next(it)로 값을 하나씩 내고, 끝나면 StopIteration을 던지는 객체. __next__와, 자기 자신을 돌려주는 __iter__를 가진다(그래서 이터레이터도 이터러블이다).\n- 이 분리가 핵심 설계다: 데이터(컨테이너)와 순회 상태(커서)를 분리해, 같은 컨테이너를 동시에 여러 커서로 순회할 수 있다.\n\n| 구분 | 이터러블(컨테이너) | 이터레이터(커서) |\n|---|---|---|\n| 필수 메서드 | __iter__ (또는 __getitem__) | __next__ + __iter__(return self) |\n| 상태 | 없음(위치를 모름) | 현재 위치 보유 |\n| 재순회 | 가능, 매번 새 커서 | 불가, 1회 소진 |\n| 예 | list, tuple, dict, set, str, range | list_iterator, map, zip, 제너레이터, 파일 |\n| len 지원 | 보통 지원 | 보통 미지원(지연) |\n\n## 2. for 문의 내부 동작\n- for x in obj 는 다음 while 루프와 의미가 같다. 바이트코드로는 GET_ITER → FOR_ITER이고, StopIteration은 인터프리터가 루프 종료 신호로 소비한다.\n\n~~~python\nnums = [10, 20, 30]\n\nit = iter(nums)                 # for의 1단계: GET_ITER\nout = []\nwhile True:\n    try:\n        x = next(it)            # 2단계: FOR_ITER\n    except StopIteration:       # 3단계: 종료 신호\n        break\n    out.append(x)\nprint(out)                      # → [10, 20, 30]\n\nit = iter(nums)\nprint(iter(it) is it)           # → True   (이터레이터의 __iter__는 self)\nprint(iter(nums) is iter(nums)) # → False  (컨테이너는 매번 새 커서)\n\nm = map(str, nums)\nprint(list(m), list(m))         # → ['10', '20', '30'] []   (1회 소진)\n\ng = (n for n in nums)\nprint(20 in g, list(g))         # → True [30]   (in 검사가 앞부분을 소비)\nprint(next(iter([]), '기본값'))  # → 기본값   (next의 기본값 인자)\n~~~\n- in 연산자도 이터레이터를 앞에서부터 소비한다. \"검사만 했는데 데이터가 사라지는\" 버그의 전형이다.\n\n## 3. 직접 구현: 컨테이너와 커서를 분리\n~~~python\nfrom collections.abc import Iterable, Iterator\n\nclass Countdown:                       # 이터러블(재순회 가능)\n    def __init__(self, start): self.start = start\n    def __iter__(self): return CountdownIter(self.start)\n\nclass CountdownIter:                   # 이터레이터(1회용 커서)\n    def __init__(self, n): self.n = n\n    def __iter__(self): return self\n    def __next__(self):\n        if self.n <= 0:\n            raise StopIteration\n        self.n -= 1\n        return self.n + 1\n\nc = Countdown(3)\nprint(list(c), list(c))                           # → [3, 2, 1] [3, 2, 1]\nprint(isinstance(c, Iterable), isinstance(c, Iterator))   # → True False\npairs = [(a, b) for a in c for b in c if a > b]  # 같은 컨테이너를 동시에 두 커서로\nprint(pairs)                                      # → [(3, 2), (3, 1), (2, 1)]\n\nclass Legacy:                          # __iter__ 없음, __getitem__만\n    def __getitem__(self, i):\n        if i >= 3:\n            raise IndexError\n        return i * i\nprint(list(Legacy()), isinstance(Legacy(), Iterable))   # → [0, 1, 4] False\nprint(list(iter(Legacy())))                       # → [0, 1, 4]  (시퀀스 프로토콜 폴백)\n~~~\n- 실무에서는 __iter__를 제너레이터 함수로 쓰면(yield) 커서 클래스를 따로 만들 필요가 없다(lc-generator 참고).\n- Legacy처럼 __getitem__만 있는 객체는 순회는 되지만 abc.Iterable 검사에 걸리지 않는다. \"이터러블인가\"는 iter(x)를 try로 감싸는 것이 가장 정확하다.\n\n## 4. iter(callable, sentinel)과 소비 함수\n~~~python\nimport io\nfrom functools import partial\n\nbuf = io.BytesIO(b'abcdefghij')\nchunks = list(iter(partial(buf.read, 4), b''))   # 빈 bytes가 나올 때까지 호출\nprint(chunks)                                    # → [b'abcd', b'efgh', b'ij']\n\ndef gen():\n    for i in range(5):\n        print(f'  produce {i}')\n        yield i\nprint(any(x > 1 for x in gen()))   # → produce 0,1,2 출력 후 True (단락 평가로 3·4는 안 만듦)\n\nnames, ages = ['a', 'b', 'c'], [30, 40]\nprint(list(zip(names, ages)))      # → [('a', 30), ('b', 40)]   ('c' 조용히 버림)\ntry:\n    list(zip(names, ages, strict=True))\nexcept ValueError as e:\n    print('ValueError:', e)        # → ValueError: zip() argument 2 is shorter than argument 1\n\ndef leaky():\n    yield next(iter([]))           # 제너레이터 안에서 새어 나온 StopIteration\ntry:\n    list(leaky())\nexcept RuntimeError as e:\n    print('RuntimeError:', e)      # → RuntimeError: generator raised StopIteration\n~~~\n- 소비 함수(sum, max, min, any, all, sorted, list, tuple, dict, str.join, zip)는 모두 이터레이터 프로토콜 위에서 동작한다. any·all은 단락 평가라 무한 이터레이터에도 쓸 수 있다.\n- 마지막 예는 PEP 479(3.7부터 기본)다. 제너레이터 안에서 StopIteration이 새면 루프가 조용히 끝나는 대신 RuntimeError로 바뀌어 버그가 드러난다.\n\n## 5. 함정·설계 판단\n- 함수가 데이터를 두 번 순회한다면(검증 후 처리, 평균과 분산) 인자 타입을 Iterable이 아닌 Sequence/Collection으로 받거나, 첫 줄에서 list(data)로 구체화한다. 이터레이터를 넘겨받으면 두 번째 순회가 조용히 비기 때문이다.\n- 순회 중인 dict·set의 크기를 바꾸면 RuntimeError(dictionary changed size during iteration). 리스트는 오류 없이 원소를 건너뛰므로 더 위험하다. 복사본을 순회하거나 새 컬렉션을 만든다.\n- 지연 이터레이터 체인은 메모리를 아끼지만, 예외가 소비 시점에 나서 스택 트레이스가 생성 지점과 멀어진다.\n- 대용량 파일은 for line in f(줄 단위 이터레이터)로 읽고, readlines()로 전부 올리지 않는다.\n\n## 6. 버전별 변화·최신 동향\n- 2.2 이터레이터 프로토콜(PEP 234), 3.0 map·filter·zip·dict 뷰가 지연 객체로, 3.7 PEP 479 기본 적용\n- 3.10 zip(strict=True)(PEP 618), 비동기 대응 aiter()·anext() 내장 추가\n- 3.12 itertools.batched, 3.13 batched(strict=True)\n- 3.14 map(strict=True)(gh-119793), 3.15 컴프리헨션·제너레이터 표현식 안의 */** 언패킹(PEP 798)\n\n> 기술사 포인트: \"컨테이너와 커서의 분리\"라는 설계 의도로 이터러블/이터레이터를 정의하고, for 문의 iter→next→StopIteration 3단계와 1회 소진 함정, 그리고 zip strict·PEP 479처럼 \"조용한 실패를 드러내는\" 방향의 언어 진화를 연결하면 깊이 있는 답이 된다.",
 "sum": "이터러블은 __iter__로 새 이터레이터를 주는 컨테이너, 이터레이터는 __next__로 값을 내고 StopIteration으로 끝나는 1회용 커서이며, for 문은 iter→next→StopIteration 처리로 동작한다. __getitem__ 폴백과 iter(callable, sentinel)도 순회 수단이다. 1회 소진·조용한 절단이 대표 함정이라 zip strict(3.10)·map strict(3.14)·PEP 479가 이를 드러내는 방향으로 진화했다.",
 "essay": {
  "q": "파이썬 이터레이션 프로토콜에 대하여 가. 이터러블과 이터레이터의 정의·차이와 설계 의도 나. for 문의 내부 동작과 시퀀스 프로토콜 폴백 다. 이터레이터 사용 시 함정과 이를 완화하는 언어 기능(zip strict, PEP 479 등)을 논하시오.",
  "intro": "이터레이터 프로토콜은 컨테이너·파일·제너레이터를 하나의 for 문으로 다루게 하는 파이썬의 기반 추상이다.",
  "body": [
   "가. __iter__/__next__/StopIteration, 컨테이너와 커서 분리, 재순회 가능 여부, abc.Iterable/Iterator",
   "나. iter()→next() 반복→StopIteration 종료, GET_ITER/FOR_ITER, __getitem__과 IndexError 폴백, iter(callable, sentinel)",
   "다. 1회 소진·in 검사의 부분 소비·순회 중 변경, zip 조용한 절단과 strict(PEP 618)·map strict(3.14), PEP 479 RuntimeError 변환",
   "설계 지침: 두 번 순회하면 Sequence로 받거나 구체화, 지연 체인의 메모리·디버깅 트레이드오프"
  ],
  "concl": "API는 받는 쪽이 몇 번 순회하는지에 맞춰 Iterable과 Sequence를 구분해 선언해야 1회 소진 버그를 예방할 수 있다.",
  "kw": [
   "__iter__",
   "__next__",
   "StopIteration",
   "1회 소진",
   "시퀀스 프로토콜",
   "iter(callable, sentinel)",
   "zip strict",
   "PEP 618",
   "PEP 479"
  ]
 },
 "rel": [
  "lc-generator",
  "lc-comprehension",
  "lc-functional"
 ]
}
);
