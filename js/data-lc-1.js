/* 파이썬 코딩 코넬 노트 데이터 (lc1) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "lc-object",
 "s": "lc",
 "area": "객체 모델",
 "title": "객체·이름·바인딩",
 "kw": [
  "PyObject",
  "참조 카운트",
  "id",
  "is vs ==",
  "가변/불변",
  "별칭",
  "얕은/깊은 복사",
  "불멸 객체(PEP 683)"
 ],
 "cues": [
  [
   "\"대입은 복사가 아니다\"를 CPython의 PyObject 수준에서 설명하라.",
   "① 모든 값은 힙의 객체이며 CPython 객체는 PyObject 헤더(참조 카운트 ob_refcnt, 타입 포인터 ob_type)로 시작한다. ② 이름(변수)은 네임스페이스에서 객체를 가리키는 참조일 뿐이라 b = a는 객체를 복제하지 않고 같은 객체에 참조를 하나 더 붙인다(참조 카운트 +1). ③ 그래서 가변 객체를 b로 바꾸면 a로도 보인다(별칭)."
  ],
  [
   "is와 ==의 차이와 각각 언제 쓰는가?",
   "is는 정체성 비교(CPython에서는 포인터 비교)로 오버로딩할 수 없고, ==는 __eq__를 호출하는 값 비교다. None·NotImplemented·sentinel 같은 싱글턴 비교에는 is, 값 비교에는 ==를 쓴다. 숫자·문자열 리터럴에 is를 쓰면 3.8부터 SyntaxWarning이 난다."
  ],
  [
   "얕은 복사와 깊은 복사의 차이, 그리고 deepcopy가 순환 참조를 처리하는 방법은?",
   "얕은 복사(copy.copy, list.copy, [:])는 바깥 컨테이너만 새로 만들고 안쪽 요소 객체는 공유한다. 깊은 복사(copy.deepcopy)는 재귀적으로 새 객체를 만든다. deepcopy는 memo 딕셔너리(id → 복사본)에 이미 복사한 객체를 기록해 순환 참조의 무한 재귀를 막고 공유 구조를 그대로 보존한다. 함수·클래스·모듈은 복사하지 않고 원본을 반환한다."
  ],
  [
   "t = ([1],) 에서 t[0] += [2] 를 실행하면 어떻게 되며 왜 그런가?",
   "TypeError가 나지만 리스트는 이미 [1, 2]로 바뀌어 있다. 증강 대입은 ① t[0]을 읽고 ② list.__iadd__로 제자리 확장한 뒤 ③ 결과를 t[0]에 다시 저장하는 순서인데, ③의 튜플 항목 대입에서 실패하기 때문이다. 증강 대입이 \"변경 + 재바인딩\" 두 단계라는 증거다."
  ],
  [
   "작은 정수 캐싱·문자열 인터닝이 언어 사양이 아닌 이유와 실무 함의는?",
   "CPython은 -5~256 정수를 미리 만든 싱글턴으로 재사용하고 식별자 모양 문자열을 인터닝하지만, 이는 메모리·속도를 위한 구현 세부라 PyPy 등 다른 구현이나 버전에 따라 달라진다. 같은 코드 객체 안 상수는 컴파일러가 합치기도 해서 결과가 실행 방식(스크립트/REPL)에 따라 바뀐다. 따라서 값 비교에 is를 쓰면 안 된다."
  ],
  [
   "PEP 683 불멸 객체(immortal objects)는 무엇이고 왜 도입됐나?",
   "3.12에 도입. None, True, False, 작은 정수 등 일부 객체의 참조 카운트를 매우 큰 고정값으로 두어 증감하지 않게 한 것이다. ① fork 후 참조 카운트 쓰기로 인한 copy-on-write 페이지 복제 감소 ② 여러 스레드·인터프리터가 공유해도 카운트 경합이 없음(free-threading, 서브인터프리터 기반) ③ 해제되지 않음 보장. 그래서 sys.getrefcount 값이 실제 참조 수와 다를 수 있고 3.14에 sys._is_immortal()이 추가됐다."
  ]
 ],
 "notes": "## 1. 개념: 객체와 이름\n- 파이썬에서 다루는 모든 값(정수, 함수, 클래스, 모듈까지)은 힙에 있는 **객체**다. CPython의 모든 객체는 **PyObject** 헤더로 시작한다: 참조 카운트(ob_refcnt)와 타입 포인터(ob_type), 그 뒤에 타입별 값이 온다. free-threaded 빌드(PEP 703)는 헤더에 소유 스레드 id와 지역/공유 참조 카운트를 따로 둔다(구현 세부).\n- 객체의 3요소: ① **정체성**(id(), 수명 동안 불변, CPython에서는 메모리 주소) ② **타입**(type(), 할 수 있는 연산을 결정) ③ **값**(가변 객체만 바뀜).\n- **이름(변수)**은 객체에 붙인 레이블이다. 모듈·클래스 네임스페이스는 dict, 함수 지역 변수는 프레임의 배열 슬롯에 \"이름 → 객체 참조\"를 저장한다. 대입문은 값을 복사하지 않고 이름을 객체에 **바인딩**한다.\n\n## 2. 동작 원리: 바인딩·참조 카운트·비교\n- b = a 는 같은 객체에 참조를 하나 더 만든다(참조 카운트 +1). del b 는 이름을 지울 뿐 객체를 지우지 않는다. 참조 카운트가 0이 되는 순간 즉시 해제되고, 순환 참조는 세대별 GC가 수거한다.\n- 함수 인자 전달은 **call by sharing**(객체 참조 전달)이다. 매개변수가 같은 객체에 바인딩되므로 내부 변경(append)은 호출자에게 보이지만, 재바인딩(x = ...)은 보이지 않는다.\n\n| 구분 | is / is not | == / != |\n|---|---|---|\n| 비교 대상 | 정체성(같은 객체인가) | 값(같다고 볼 수 있는가) |\n| 구현 | 포인터 비교, 오버로딩 불가 | __eq__ / __ne__ 호출 |\n| 비용 | O(1) | 타입에 따라 O(n)까지 |\n| 쓸 곳 | None, sentinel, 싱글턴 | 일반 값 비교 |\n\n| 불변(immutable) | 가변(mutable) |\n|---|---|\n| int, float, complex, bool, str, bytes, tuple, frozenset, frozendict(3.15) | list, dict, set, bytearray, 대부분의 사용자 정의 객체 |\n| 해시 가능(내용이 모두 불변일 때), 공유 안전 | 제자리 변경 가능, 별칭 주의 |\n\n~~~python\ndef add_item(bag, item):\n    bag.append(item)      # 공유 객체를 변경 → 호출자에게 보임\n    bag = ['new']         # 지역 이름 재바인딩 → 호출자와 무관\n    return bag\n\na = [1, 2]\nb = a                     # 별칭: 같은 객체\nr = add_item(b, 3)\nprint(a, a is b)          # → [1, 2, 3] True\nprint(r)                  # → ['new']\nx = [1, 2, 3]\nprint(x == a, x is a)     # → True False\n~~~\n\n## 3. 얕은 복사와 깊은 복사\n- **얕은 복사**: 바깥 컨테이너만 새로 만든다. 안쪽 요소는 같은 객체를 가리킨다. list.copy(), 리스트[:], dict.copy(), copy.copy().\n- **깊은 복사**: copy.deepcopy가 재귀적으로 새 객체를 만든다. **memo 딕셔너리**(id → 복사본)로 이미 복사한 객체를 기억해 순환 참조의 무한 재귀를 막고, 원본에서 공유하던 객체는 복사본에서도 공유되게 한다. __deepcopy__(self, memo)로 사용자 정의 가능. 함수·클래스·모듈은 \"복사\"하지 않고 원본을 그대로 돌려준다.\n- 3.13부터 **copy.replace(obj, **changes)**: namedtuple, dataclass, __replace__를 정의한 클래스에서 일부 필드만 바꾼 새 객체를 만든다(불변 객체 갱신 패턴).\n\n~~~python\nimport copy\nfrom dataclasses import dataclass\n\nsrc = {'tags': ['a'], 'n': 1}\nshallow = copy.copy(src)\ndeep = copy.deepcopy(src)\nsrc['tags'].append('b')\nprint(shallow['tags'], deep['tags'])   # → ['a', 'b'] ['a']\n\nloop = [1]\nloop.append(loop)                      # 자기 자신을 담은 순환 구조\nc = copy.deepcopy(loop)\nprint(c[1] is c, c is not loop)        # → True True\n\n@dataclass(frozen=True)\nclass Cfg:\n    host: str\n    port: int = 80\n\nbase = Cfg('svc')\nprint(copy.replace(base, port=8080))   # → Cfg(host='svc', port=8080)\n~~~\n\n## 4. 함정: 별칭과 증강 대입\n- [[]] * 3 은 같은 리스트 객체 3개의 참조를 복제한다 → 하나를 바꾸면 세 줄이 다 바뀐다. 리스트 컴프리헨션으로 매번 새 객체를 만든다.\n- 증강 대입 x += y 는 \"__iadd__로 제자리 변경 → 결과를 다시 x에 저장\" 두 단계다. 튜플 안 리스트에 += 하면 변경은 성공하고 저장(튜플 항목 대입)만 실패한다.\n\n~~~python\ngrid = [[]] * 3\ngrid[0].append('x')\nprint(grid)                       # → [['x'], ['x'], ['x']]\ngrid = [[] for _ in range(3)]\ngrid[0].append('x')\nprint(grid)                       # → [['x'], [], []]\n\nt = ([1],)\ntry:\n    t[0] += [2]\nexcept TypeError as e:\n    print('TypeError:', e)        # → TypeError: 'tuple' object does not support item assignment\nprint(t)                          # → ([1, 2],)\n~~~\n\n## 5. 캐싱·인터닝·불멸 객체 (CPython 구현 세부, 언어 사양 아님)\n- **작은 정수 캐시**: -5 ~ 256 정수는 인터프리터 시작 때 만든 객체를 재사용한다.\n- **문자열 인터닝**: 식별자처럼 생긴 상수 문자열, 속성·변수 이름은 자동 인터닝되어 dict 키 비교가 포인터 비교로 끝난다. sys.intern()으로 수동 인터닝(인터닝된 문자열은 불멸이 아니므로 참조를 유지해야 함).\n- **상수 병합**: 한 코드 객체 안의 같은 상수는 컴파일러가 하나로 합칠 수 있어 스크립트에서 a = 1000; b = 1000; a is b 가 True로 보이기도 한다. 결과가 실행 방식에 좌우되므로 값 비교에 is를 쓰면 안 된다.\n- **불멸 객체(PEP 683, 3.12)**: None, True, False, 작은 정수 등은 참조 카운트를 고정된 큰 값으로 두고 증감하지 않는다. fork 후 copy-on-write 감소, 스레드 간 카운트 경합 제거가 목적. 3.14에 sys._is_immortal() 추가.\n\n~~~python\n# Python 3.14\nimport sys\na, b = int('100'), int('100')     # 런타임에 생성(상수 병합 배제)\nc, d = int('257'), int('257')\nprint(a is b, c is d)             # → True False  (작은 정수 캐시, 구현 세부)\nprint(c == d)                     # → True\nprint(sys._is_immortal(None), sys._is_immortal(c))   # → True False\nassert sys.getrefcount(None) > 1_000_000   # 불멸 객체는 카운트가 실제 참조 수와 무관\ns1 = ''.join(['dyn', 'amic'])\ns2 = ''.join(['dyn', 'amic'])\nprint(s1 == s2, s1 is s2, sys.intern(s1) is sys.intern(s2))   # → True False True\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.8: 리터럴에 is 비교 시 SyntaxWarning.\n- 3.12: PEP 683 불멸 객체(getrefcount 값이 실제 참조 수와 다를 수 있음).\n- 3.13: copy.replace / __replace__, free-threaded 실험 빌드(PEP 703). 3.14: free-threaded 공식 지원(PEP 779), sys._is_immortal().\n- 3.15: 내장 불변 매핑 frozendict(PEP 814), sentinel(PEP 661) — 불변·싱글턴 객체를 언어 차원에서 더 지원하는 흐름.\n\n> 기술사 포인트: \"이름 → 참조 → 객체(PyObject: refcnt·type·value)\" 3단 그림으로 시작하고, 별칭 문제 → 복사 전략 → 구현 세부(캐시·불멸 객체)는 사양이 아님을 구분해 쓰면 깊이가 드러난다.\n> 견해: 공유 상태 버그의 대부분은 별칭에서 오므로, 경계(API 입력·캐시·설정)에서는 불변 타입(tuple, frozen dataclass, frozendict)을 기본으로 삼는 설계가 안전하다.",
 "sum": "파이썬 변수는 객체에 붙은 이름이며 대입·인자 전달은 참조 공유(call by sharing)다. is는 정체성, ==는 값 비교이고, 가변 객체의 별칭 문제는 얕은/깊은 복사나 불변 타입으로 다룬다. 작은 정수 캐시·인터닝·불멸 객체(PEP 683, 3.12)는 CPython 구현 세부라 의존하면 안 된다.",
 "essay": {
  "q": "파이썬의 객체 모델에 대하여 가. 객체의 3요소와 이름 바인딩(call by sharing) 나. 가변/불변 객체의 별칭 문제와 얕은 복사·깊은 복사 다. CPython 참조 카운트와 불멸 객체(PEP 683)의 설계 의도를 설명하시오.",
  "intro": "파이썬은 \"모든 것이 객체이고 변수는 객체를 가리키는 이름\"인 참조 의미론 언어로, 이를 정확히 이해해야 공유 상태 버그를 막을 수 있다.",
  "body": [
   "객체 3요소(정체성·타입·값)와 PyObject 헤더(ob_refcnt, ob_type), 이름 바인딩과 call by sharing, is vs == 비교표",
   "가변/불변 분류, 별칭 함정([[]]*3, 튜플 안 리스트 +=), copy.copy vs copy.deepcopy(memo로 순환·공유 보존), 3.13 copy.replace",
   "참조 카운트 즉시 해제 + 세대별 GC, 작은 정수 캐시·인터닝은 구현 세부, PEP 683 불멸 객체(3.12)의 효과: CoW 감소·스레드 경합 제거·free-threading 기반"
  ],
  "concl": "경계 지점에는 불변 타입을 기본으로 쓰고 구현 세부(캐시·is 비교)에 의존하지 않는 것이 이식성과 안정성을 함께 얻는 길이다.",
  "kw": [
   "PyObject",
   "참조 카운트",
   "정체성",
   "call by sharing",
   "별칭",
   "얕은 복사",
   "deepcopy",
   "memo",
   "PEP 683"
  ]
 },
 "rel": [
  "lc-hash",
  "rt-memory",
  "lc-func"
 ]
},
{
 "id": "lc-datamodel",
 "s": "lc",
 "area": "객체 모델",
 "title": "데이터 모델과 특수 메서드",
 "kw": [
  "특수 메서드(dunder)",
  "__repr__/__str__",
  "시퀀스 프로토콜",
  "역연산 __radd__",
  "NotImplemented",
  "__bool__",
  "타입에서 조회",
  "덕 타이핑"
 ],
 "cues": [
  [
   "파이썬 데이터 모델이란 무엇이고 특수 메서드는 문법과 어떻게 연결되는가?",
   "데이터 모델은 객체가 언어 문법·내장 함수와 상호작용하는 규약이다. len(x)는 type(x).__len__(x), x[k]는 __getitem__, a + b는 __add__/__radd__, for는 __iter__, with는 __enter__/__exit__를 호출한다. 클래스가 프로토콜을 구현하면 내장 타입처럼 문법을 그대로 쓸 수 있다."
  ],
  [
   "특수 메서드를 인스턴스가 아니라 타입에서 조회하는 이유는?",
   "① 속도: 클래스 생성 시 특수 메서드가 C 수준 타입 슬롯(nb_add, mp_length 등)에 채워져 인터프리터가 슬롯을 직접 호출한다. ② 메타클래스 혼동 방지: repr(클래스)는 클래스 자신의 __repr__이 아니라 메타클래스(type)의 것을 써야 한다. 그래서 인스턴스 __dict__에 __len__을 넣어도 len()은 무시하고 __getattr__도 거치지 않는다."
  ],
  [
   "a + b 를 평가하는 정확한 순서는?",
   "① type(b)가 type(a)의 하위 클래스이고 역연산을 재정의했다면 b.__radd__(a)를 먼저 시도 ② 아니면 a.__add__(b) ③ 결과가 NotImplemented이면 b.__radd__(a) ④ 둘 다 NotImplemented이면 TypeError. 하위 클래스 우선 규칙은 하위 클래스가 연산 결과 타입을 결정할 수 있게 하려는 것이다."
  ],
  [
   "NotImplemented와 NotImplementedError의 차이와 3.14 변화는?",
   "NotImplemented는 이항 특수 메서드가 \"이 조합은 모르니 상대에게 넘겨라\"라고 반환하는 싱글턴 값이고, NotImplementedError는 추상 메서드 미구현을 알리는 예외다. NotImplemented를 불리언 문맥에서 쓰면 3.9부터 DeprecationWarning, 3.14부터 TypeError다."
  ],
  [
   "__repr__과 __str__의 역할 차이와 폴백 규칙은?",
   "__repr__은 개발자용으로 모호하지 않게(가능하면 eval로 재생성 가능한 형태) 쓰고, __str__은 사용자용 표시다. __str__이 없으면 str()은 __repr__로 폴백하며, 컨테이너를 출력할 때 요소는 repr로 표시된다. 그래서 최소한 __repr__은 항상 구현하는 것이 좋다."
  ],
  [
   "__getitem__만 정의한 클래스에서 for와 in이 동작하는 이유와 __bool__ 폴백 규칙은?",
   "__iter__가 없으면 iter()가 구형 시퀀스 프로토콜로 0, 1, 2… 인덱스로 __getitem__을 호출하다 IndexError에서 멈추는 반복자를 만든다. in은 __contains__가 없으면 이 반복으로 찾는다. bool(x)는 __bool__ → 없으면 __len__() != 0 → 둘 다 없으면 True."
  ]
 ],
 "notes": "## 1. 개념: 언어를 프레임워크처럼 쓰는 규약\n- **데이터 모델**은 객체가 문법·내장 함수와 상호작용하는 규약이다. 사용자는 len(x), x[k], a + b, for, with 같은 문법을 쓰고, 인터프리터는 이를 **특수 메서드(dunder)** 호출로 바꾼다. 특수 메서드는 직접 호출하지 않고 문법이 대신 부른다.\n- 효과: 사용자 정의 클래스도 내장 타입과 같은 문법·표준 라이브러리(sorted, sum, random.choice 등)와 바로 맞물린다. 이것이 \"Pythonic\"의 실체다.\n\n| 문법 | 특수 메서드 | CPython 타입 슬롯(구현 세부) |\n|---|---|---|\n| len(x) | __len__ | mp_length / sq_length |\n| x[k] | __getitem__ | mp_subscript |\n| a + b | __add__, __radd__ | nb_add |\n| bool(x), if x | __bool__ → __len__ | nb_bool |\n| repr(x) / str(x) | __repr__ / __str__ | tp_repr / tp_str |\n| hash(x) | __hash__ | tp_hash |\n| iter(x), for | __iter__ (없으면 __getitem__) | tp_iter |\n| with | __enter__ / __exit__ | (슬롯 없음, 특수 조회) |\n\n## 2. 암묵 호출 규칙: 타입에서 조회한다\n- 문법이 부르는 특수 메서드는 **type(x)에서** 찾는다. 인스턴스 __dict__에 넣은 __len__은 무시되고, __getattribute__ / __getattr__도 거치지 않는다.\n- 이유 ① 속도: 클래스를 만들 때 특수 메서드가 C 슬롯에 채워져 인터프리터가 딕셔너리 조회 없이 슬롯을 바로 호출한다. ② 일관성: repr(int)는 int.__repr__(인스턴스용)이 아니라 type.__repr__을 써야 하므로 \"타입에서 조회\"가 아니면 메타 수준이 꼬인다.\n\n~~~python\nclass Box:\n    def __init__(self, items):\n        self.items = list(items)\n    def __len__(self):\n        return len(self.items)\n    def __getattr__(self, name):          # 일반 속성에만 쓰임\n        return f'dynamic:{name}'\n\nb = Box([1, 2, 3])\nb.__len__ = lambda: 999                   # 인스턴스에 넣어도\nprint(len(b))                             # → 3   (타입의 __len__ 사용)\nprint(b.__len__())                        # → 999 (명시적 속성 조회는 인스턴스 우선)\nprint(b.color)                            # → dynamic:color\ntry:\n    iter(b)                               # __iter__·__getitem__ 없음, __getattr__ 무시\nexcept TypeError as e:\n    print('TypeError:', e)                # → TypeError: 'Box' object is not iterable\n~~~\n\n## 3. __repr__ / __str__ 와 연산자 오버로딩\n- __repr__: 개발자용, 모호하지 않게. __str__: 사용자용. __str__이 없으면 __repr__로 폴백, 컨테이너 안 요소는 repr로 표시, f-string의 !r은 repr.\n- **a + b 평가 순서**: ① type(b)가 type(a)의 하위 클래스이고 __radd__를 재정의했으면 b.__radd__(a) 먼저 ② a.__add__(b) ③ NotImplemented면 b.__radd__(a) ④ 모두 NotImplemented면 TypeError.\n- **NotImplemented**(반환하는 싱글턴 값)와 **NotImplementedError**(예외)를 구분한다. 모르는 타입이면 예외를 던지지 말고 NotImplemented를 반환해야 상대 타입이 처리할 기회를 얻는다.\n- __iadd__가 없으면 a += b는 a = a + b로 폴백. ==는 양쪽 모두 NotImplemented면 is로 폴백하고, != 는 기본적으로 __eq__ 결과를 뒤집는다.\n\n~~~python\nclass Vec:\n    __match_args__ = ('x', 'y')\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n    def __repr__(self):\n        return f'Vec({self.x!r}, {self.y!r})'\n    def __add__(self, other):\n        if isinstance(other, Vec):\n            return Vec(self.x + other.x, self.y + other.y)\n        if other == 0:                    # sum()의 시작값 0 지원\n            return self\n        return NotImplemented\n    __radd__ = __add__\n    def __mul__(self, k):\n        if isinstance(k, (int, float)):\n            return Vec(self.x * k, self.y * k)\n        return NotImplemented\n    __rmul__ = __mul__\n    def __eq__(self, other):\n        if not isinstance(other, Vec):\n            return NotImplemented\n        return (self.x, self.y) == (other.x, other.y)\n    __hash__ = None                       # 가변 + __eq__ → 해시 불가로 명시\n    def __bool__(self):\n        return bool(self.x or self.y)\n\nvs = [Vec(1, 2), Vec(3, 4)]\nprint(sum(vs))                  # → Vec(4, 6)   (0 + Vec → Vec.__radd__)\nprint(3 * Vec(1, 1))            # → Vec(3, 3)   (int.__mul__ → NotImplemented → __rmul__)\nprint(bool(Vec(0, 0)), vs)      # → False [Vec(1, 2), Vec(3, 4)]\ntry:\n    Vec(1, 2) + 'a'\nexcept TypeError as e:\n    print('TypeError:', e)      # → TypeError: unsupported operand type(s) for +: 'Vec' and 'str'\n~~~\n\n## 4. 하위 클래스 우선 규칙과 3.14의 NotImplemented\n~~~python\n# Python 3.14\nclass Money:\n    def __init__(self, v): self.v = v\n    def __add__(self, o):\n        return type(self)(self.v + o.v) if isinstance(o, Money) else NotImplemented\n    def __radd__(self, o):\n        return self.__add__(o)\n\nclass Won(Money):\n    def __radd__(self, o):              # 하위 클래스가 역연산 재정의\n        return Won(self.v + o.v)\n\nr = Money(1) + Won(2)                   # Won.__radd__가 먼저 호출됨\nprint(type(r).__name__, r.v)            # → Won 3\ntry:\n    bool(NotImplemented)\nexcept TypeError as e:\n    print('TypeError:', e)              # → TypeError: NotImplemented should not be used in a boolean context\n~~~\n\n## 5. 프로토콜과 덕 타이핑\n- **시퀀스 프로토콜**: __iter__가 없어도 __getitem__만 있으면 iter()가 0부터 IndexError까지 인덱스로 도는 반복자를 만든다. in은 __contains__ → 없으면 반복 비교.\n- **진릿값**: __bool__ → 없으면 __len__() != 0 → 둘 다 없으면 항상 True.\n- **덕 타이핑**: \"꽥꽥하면 오리\" — 상속이 아니라 프로토콜 구현으로 호환. 명시가 필요하면 collections.abc(런타임 isinstance, register·__subclasshook__) 또는 typing.Protocol(정적 검사)을 쓴다.\n\n~~~python\nfrom collections.abc import Sequence\n\nclass Squares:\n    def __init__(self, n): self.n = n\n    def __getitem__(self, i):\n        if not 0 <= i < self.n:\n            raise IndexError(i)\n        return i * i\n\nsq = Squares(5)\nprint(list(sq), 9 in sq, 10 in sq)    # → [0, 1, 4, 9, 16] True False\nprint(isinstance(sq, Sequence))       # → False  (덕 타이핑은 되지만 ABC는 아님)\nSequence.register(Squares)            # 가상 하위 클래스로 등록\nprint(isinstance(sq, Sequence))       # → True\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.12: PEP 688 __buffer__로 파이썬 클래스도 버퍼 프로토콜 구현 가능.\n- 3.13: __replace__ (copy.replace 지원).\n- 3.14: NotImplemented의 불리언 평가가 TypeError(3.9부터 경고), int()가 더 이상 __trunc__에 위임하지 않음(__int__ 또는 __index__ 필요), 3인자 pow()도 __rpow__를 시도.\n\n> 기술사 포인트: \"문법 → 특수 메서드 → C 슬롯\" 연결표와 이항 연산 4단계 순서(하위 클래스 우선 → __add__ → __radd__ → TypeError)를 쓰고, NotImplemented 반환의 의미(협력적 디스패치)를 설명하면 원리 수준 답안이 된다.\n> 견해: 특수 메서드는 \"필요한 프로토콜만 최소로\" 구현하고, 모르는 타입에는 예외 대신 NotImplemented를 돌려주는 것이 다른 라이브러리와 공존하는 설계다.",
 "sum": "데이터 모델은 문법·내장 함수를 특수 메서드 호출로 연결하는 규약이며, 특수 메서드는 속도와 일관성을 위해 인스턴스가 아닌 타입(C 슬롯)에서 조회된다. 이항 연산은 하위 클래스 역연산 우선 → __add__ → __radd__ → TypeError 순이고, 모르는 타입에는 NotImplemented를 반환해 협력적으로 디스패치한다(3.14부터 그 불리언 평가는 TypeError).",
 "essay": {
  "q": "파이썬 데이터 모델에 대하여 가. 특수 메서드와 문법의 연결 구조(타입 슬롯, 타입에서의 조회 규칙) 나. 이항 연산자 디스패치 순서와 NotImplemented의 역할 다. 시퀀스 프로토콜·덕 타이핑과 ABC·Protocol을 비교하여 설명하시오.",
  "intro": "파이썬은 특수 메서드 규약(데이터 모델)을 통해 사용자 정의 타입이 내장 문법에 그대로 참여하게 하는 \"프레임워크형 언어\"다.",
  "body": [
   "문법↔특수 메서드↔C 슬롯(nb_add, mp_length, tp_repr) 표, 타입에서 조회하는 이유(속도·메타클래스 일관성), 인스턴스 속성·__getattr__ 우회",
   "__repr__/__str__ 폴백, a + b 4단계(하위 클래스 __radd__ 우선 → __add__ → __radd__ → TypeError), NotImplemented vs NotImplementedError, __iadd__ 폴백, 3.14 불리언 평가 TypeError",
   "__getitem__ 기반 구형 시퀀스 프로토콜, __bool__→__len__ 폴백, 덕 타이핑 vs collections.abc(register, __subclasshook__) vs typing.Protocol(정적 구조적 타이핑)"
  ],
  "concl": "필요한 프로토콜만 최소 구현하고 NotImplemented로 협력하는 것이 라이브러리 간 상호운용성을 높이는 설계 원칙이다.",
  "kw": [
   "데이터 모델",
   "특수 메서드",
   "타입 슬롯",
   "__radd__",
   "NotImplemented",
   "__repr__",
   "시퀀스 프로토콜",
   "덕 타이핑",
   "Protocol"
  ]
 },
 "rel": [
  "lc-hash",
  "lc-iter",
  "lc-descriptor"
 ]
},
{
 "id": "lc-builtin-types",
 "s": "lc",
 "area": "객체 모델",
 "title": "내장 수치·문자열 타입의 내부",
 "kw": [
  "임의 정밀도 int(30비트 digit)",
  "IEEE 754",
  "math.isclose",
  "decimal/fractions",
  "bool ⊂ int",
  "PEP 393",
  "memoryview",
  "불변성"
 ],
 "cues": [
  [
   "CPython int가 임의 정밀도를 지원하는 방식과 비용은?",
   "int는 부호·크기와 digit 배열로 표현되며 digit 하나는 기본 30비트다(sys.int_info). 크기 제한 없이 자라지만 덧셈 O(n), 큰 수 곱셈은 Karatsuba, 객체 크기도 digit 수에 비례한다. 10진 int↔str 변환은 이차 시간이라 3.11부터 기본 4300자리 제한(CVE-2020-10735 대응)이 있다."
  ],
  [
   "0.1 + 0.2 != 0.3 인 이유와 올바른 비교·대안은?",
   "float는 IEEE 754 binary64(가수 53비트)라 0.1 같은 십진 소수는 이진 무한 소수가 되어 가장 가까운 값으로 반올림된다. 비교는 math.isclose(기본 rel_tol=1e-09, 0 근처는 abs_tol 지정), 합은 math.fsum. 정확한 십진 계산은 decimal.Decimal(문자열로 생성), 유리수는 fractions.Fraction."
  ],
  [
   "bool이 int의 하위 클래스라서 생기는 현상과 3.12 변화는?",
   "True == 1, hash(True) == hash(1)이라 dict에서 1과 True는 같은 키가 되고, sum(조건 리스트)로 개수를 셀 수 있다. 2.3에서 bool을 추가할 때 하위 호환 때문에 int를 상속했다. ~True는 -2가 되어 오해를 부르므로 3.12부터 bool의 ~ 연산은 DeprecationWarning이다(3.15 메시지는 3.16 제거 예정이라고 안내)."
  ],
  [
   "PEP 393 유연한 문자열 표현은 무엇이고 어떤 이점·특성이 있나?",
   "3.3 도입. 문자열 안 최대 코드 포인트에 따라 문자당 1바이트(Latin-1), 2바이트(UCS-2), 4바이트(UCS-4)로 저장한다. 모든 문자열을 4바이트로 저장하던 방식보다 메모리를 크게 줄이면서 인덱싱 O(1)을 유지한다. 대신 ASCII 문자열에 이모지 하나만 붙어도 전체가 4바이트 폭이 된다(구현 세부)."
  ],
  [
   "bytes, bytearray, memoryview의 차이와 memoryview를 쓰는 이유는?",
   "bytes는 불변 바이트 시퀀스, bytearray는 가변, memoryview는 버퍼 프로토콜을 이용해 다른 객체의 메모리를 복사 없이 보는 뷰다. 큰 버퍼를 슬라이싱·부분 수정할 때 복사 비용을 없앤다. 3.15에는 bytearray를 복사 없이 bytes로 넘기는 bytearray.take_bytes()가 추가됐다."
  ],
  [
   "내장 수치·문자열 타입을 불변으로 설계해서 얻는 이점은?",
   "① 해시 가능 → dict 키·set 원소로 사용 ② 스레드·함수 간 공유해도 방어적 복사 불필요 ③ 캐싱·인터닝·상수 병합 같은 최적화 가능 ④ 추론이 쉬움. 대신 반복 연결은 매번 새 객체를 만들므로 문자열 누적은 join, 바이트 누적은 bytearray/io.BytesIO를 쓴다."
  ]
 ],
 "notes": "## 1. int: 임의 정밀도 정수\n- CPython int(PyLongObject)는 부호·크기와 **digit 배열**로 표현된다. digit 하나는 기본 **30비트**(sys.int_info.bits_per_digit) — 64비트 곱셈 결과가 넘치지 않게 고른 크기다(구현 세부).\n- 크기 제한이 없지만 비용은 자릿수에 비례한다: 덧셈 O(n), 큰 수 곱셈은 Karatsuba, 객체 크기도 커진다. 10진 문자열 변환은 이차 시간이라 **3.11부터 기본 4300자리 제한**(CVE-2020-10735, 해시 DoS와 같은 계열의 서비스 거부 대응). sys.set_int_max_str_digits, PYTHONINTMAXSTRDIGITS, -X int_max_str_digits로 조정. 2·4·8·16·32진 변환은 제한 없음.\n- **bool은 int의 하위 클래스**(2.3 도입 시 하위 호환): True == 1, hash 같음 → dict에서 1과 True는 같은 키. 3.12부터 ~True 같은 bool 비트 반전은 DeprecationWarning.\n\n~~~python\nimport sys\nprint(sys.int_info.bits_per_digit)        # → 30\nbig = 2 ** 200\nprint(big.bit_length(), big % 1000)       # → 201 376\nassert sys.getsizeof(big) > sys.getsizeof(1)   # 자릿수만큼 객체가 커짐 (크기 값은 구현 세부)\ntry:\n    str(10 ** 5000)\nexcept ValueError as e:\n    print('ValueError:', str(e)[:50])     # → ValueError: Exceeds the limit (4300 digits) for integer string\nprint(len(hex(10 ** 6000)) > 4300)        # → True  (16진 변환은 제한 없음)\nd = {1: 'int', True: 'bool', 1.0: 'float'}\nprint(d, True + True, sum(x > 2 for x in [1, 3, 5]))   # → {1: 'float'} 2 2\n~~~\n\n## 2. float: IEEE 754 binary64\n- C double = 부호 1 + 지수 11 + 가수 52(+숨은 1비트 = 53비트 정밀도), 십진 약 15~17자리. 0.1은 이진수로 무한 소수라 가장 가까운 표현값으로 반올림되고, 그 오차가 누적되어 0.1 + 0.2 != 0.3.\n- repr(float)은 원래 값으로 왕복되는 **최단 십진 문자열**(3.1부터)이라 0.1이 0.1로 보이지만 저장값은 0.1000000000000000055511…이다.\n- 비교는 **math.isclose**(기본 rel_tol=1e-09, abs_tol=0.0 → 0과 비교할 땐 abs_tol 필수), 합은 **math.fsum**. NaN은 자기 자신과도 같지 않다(단, 컨테이너의 in은 is를 먼저 검사).\n- **decimal**: 십진 부동소수점, 컨텍스트 정밀도(기본 28자리)·반올림 모드 지정, 금융·회계. 반드시 Decimal('0.1')처럼 문자열로 생성(Decimal(0.1)은 이진 오차까지 복사). **fractions**: 분자/분모 정수로 정확한 유리수, 느리고 분모가 커질 수 있음.\n\n| 타입 | 표현 | 정확성 | 상대 속도 | 용도 |\n|---|---|---|---|---|\n| int | 30비트 digit 배열 | 정확(무한 정밀도) | 빠름(작은 수) | 카운트, ID, 암호 연산 |\n| float | IEEE 754 binary64 | 근사(53비트) | 가장 빠름(하드웨어) | 과학·통계·ML |\n| Decimal | 십진 부동소수점 | 십진 정확, 정밀도 지정 | 느림(C 구현 libmpdec) | 금액, 세금 |\n| Fraction | 정수 분자/분모 | 유리수 정확 | 매우 느림 | 기호 계산, 비율 |\n\n~~~python\nimport math\nfrom decimal import Decimal, getcontext\nfrom fractions import Fraction\n\nprint(0.1 + 0.2 == 0.3, 0.1 + 0.2)        # → False 0.30000000000000004\nprint(f'{0.1:.20f}')                      # → 0.10000000000000000555\nprint(math.isclose(0.1 + 0.2, 0.3))       # → True\nprint(math.isclose(1e-12, 0.0), math.isclose(1e-12, 0.0, abs_tol=1e-9))   # → False True\nprint(sum([0.1] * 10), math.fsum([0.1] * 10))   # → 0.9999999999999999 1.0\nprint(Decimal('0.1') + Decimal('0.2'), Decimal(0.1) == Decimal('0.1'))   # → 0.3 False\ngetcontext().prec = 6\nprint(Decimal(1) / Decimal(7))            # → 0.142857\nprint(Fraction(1, 10) + Fraction(2, 10), (0.1).as_integer_ratio()[1] == 2 ** 55)   # → 3/10 True\nnan = float('nan')\nprint(nan == nan, nan in [nan])           # → False True  (in은 동일성 먼저)\n~~~\n\n## 3. str: 유니코드와 PEP 393\n- str은 **유니코드 코드 포인트**의 불변 시퀀스다. len은 코드 포인트 수이지 화면상 글자(자소 결합, 이모지 시퀀스) 수가 아니다.\n- **PEP 393(3.3) 유연한 문자열 표현**: 문자열의 최대 코드 포인트에 따라 문자당 1바이트(≤ U+00FF), 2바이트(≤ U+FFFF), 4바이트로 저장한다. 메모리를 줄이면서 인덱싱 O(1) 유지. 한글(U+AC00대)은 2바이트, 이모지는 4바이트 폭(구현 세부).\n- 불변이므로 s += t 를 반복하면 매번 새 문자열이 생길 수 있다(CPython의 제자리 최적화는 구현 세부라 믿지 말 것) → 조각을 모아 ''.join.\n\n## 4. bytes · bytearray · memoryview\n- bytes(불변)·bytearray(가변)는 0~255 정수 시퀀스. 텍스트↔바이트는 encode/decode로 명시 변환.\n- **memoryview**는 버퍼 프로토콜로 다른 객체의 메모리를 **복사 없이** 보는 뷰: 큰 버퍼의 부분 슬라이스·수정, 네트워크·파일 I/O 파싱에 유리.\n\n~~~python\nimport sys\nfor s in ['a' * 100, 'ä' * 100, '한' * 100, '😀' * 100]:\n    per_char = (sys.getsizeof(s) - sys.getsizeof(s[:50])) / 50\n    print(repr(s[0]), len(s), per_char)   # 문자당 바이트 수 (CPython 구현 세부)\n# → 'a' 100 1.0 / 'ä' 100 1.0 / '한' 100 2.0 / '😀' 100 4.0  (각 줄에 출력)\nprint(len('한'.encode('utf-8')), len('👍🏽'))   # → 3 2  (코드 포인트 2개짜리 이모지)\n\nbuf = bytearray(b'header:payload')\nview = memoryview(buf)[7:]                # 복사 없는 뷰\nview[0:3] = b'PAY'                        # 원본 buf가 바뀜\nprint(buf, bytes(view[:3]))               # → bytearray(b'header:PAYload') b'PAY'\nassert view.obj is buf\n~~~\n\n## 5. 불변성이 주는 이점과 대가\n- 이점: ① 해시 가능 → dict 키·set 원소 ② 공유해도 안전(스레드·함수 경계에서 방어적 복사 불필요) ③ 캐싱·인터닝·상수 병합 ④ 추론 용이.\n- 대가: 수정마다 새 객체 → 누적 작업에는 가변 버퍼(list + join, bytearray, io.StringIO/BytesIO)를 쓴다.\n\n## 6. 버전별 변화·최신 동향\n- 3.1: float repr 최단 왕복 문자열. 3.3: PEP 393. 3.6: 숫자 리터럴 밑줄(PEP 515, 1_000_000).\n- 3.11: int↔str 4300자리 제한, str/bytes 해시에 siphash13. 3.12: bool의 ~ 연산 폐기 예고(3.15 경고문은 3.16 제거 예정).\n- 3.14: float.from_number(), Decimal.from_number(), Fraction.from_number(), decimal.IEEEContext(), int()가 __trunc__에 위임하지 않음.\n- 3.15: math.integer 모듈(PEP 791), bytearray.take_bytes()(복사 없이 bytes로), UTF-8 기본 인코딩(PEP 686).\n\n> 기술사 포인트: 수치 타입은 \"표현 방식 → 오차·비용 → 용도\" 비교표로, 문자열은 PEP 393의 가변 폭 저장과 len이 코드 포인트 수라는 점을 함께 쓰면 내부 이해가 드러난다.\n> 견해: 금액은 Decimal(문자열 생성) 또는 최소 단위 정수(원·센트)로, 과학 계산은 float + isclose로 — 타입 선택 자체가 정확성 요구사항을 문서화하는 설계 결정이다.",
 "sum": "int는 30비트 digit 배열의 임의 정밀도 정수(3.11부터 10진 변환 4300자리 제한), float는 IEEE 754 binary64 근사값이라 isclose·fsum·Decimal·Fraction으로 보완하며, bool은 int 하위 클래스다. str은 PEP 393으로 최대 코드 포인트에 따라 1·2·4바이트 폭으로 저장되고, bytes·bytearray·memoryview로 바이트를 복사 없이 다룬다. 불변성은 해시·공유·캐싱을 가능하게 하는 설계 선택이다.",
 "essay": {
  "q": "파이썬 내장 수치·문자열 타입의 내부 구현에 대하여 가. int의 임의 정밀도 표현과 비용(int↔str 변환 제한 포함) 나. float의 IEEE 754 오차와 decimal·fractions를 이용한 대안 다. str의 PEP 393 표현과 bytes·memoryview, 불변성의 설계 이점을 설명하시오.",
  "intro": "내장 수치·문자열 타입의 표현 방식을 알아야 정확성·성능·보안(DoS) 요구에 맞는 타입을 고를 수 있다.",
  "body": [
   "int: 부호·크기 + 30비트 digit 배열, 연산 비용(덧셈 O(n), Karatsuba), 10진 변환 이차 시간 → 3.11 4300자리 제한(CVE-2020-10735), bool ⊂ int와 dict 키 충돌",
   "float: binary64(53비트 가수), 0.1+0.2 오차, 최단 repr, math.isclose(rel_tol/abs_tol)·fsum, Decimal(문자열 생성, 컨텍스트 정밀도)·Fraction 비교표",
   "str: 코드 포인트 시퀀스, PEP 393 1/2/4바이트 가변 폭, join 누적, bytes/bytearray/memoryview(버퍼 프로토콜·제로 카피), 3.15 bytearray.take_bytes",
   "불변성 이점: 해시 가능·공유 안전·캐싱/인터닝, 대가와 가변 버퍼 대안"
  ],
  "concl": "타입 선택이 곧 정확성·성능 요구의 명세이므로, 금액은 Decimal·정수, 과학 계산은 float+isclose처럼 용도별 원칙을 팀 표준으로 정하는 것이 바람직하다.",
  "kw": [
   "임의 정밀도",
   "digit",
   "4300",
   "IEEE 754",
   "isclose",
   "Decimal",
   "Fraction",
   "PEP 393",
   "memoryview"
  ]
 },
 "rel": [
  "lc-object",
  "lc-strings",
  "lc-hash"
 ]
},
{
 "id": "lc-collections",
 "s": "lc",
 "area": "객체 모델",
 "title": "리스트·튜플·딕셔너리·셋의 구현과 복잡도",
 "kw": [
  "동적 배열",
  "분할상환 O(1)",
  "해시 테이블",
  "compact dict",
  "삽입 순서(3.7)",
  "키 공유 딕셔너리",
  "collections",
  "frozendict(PEP 814)"
 ],
 "cues": [
  [
   "list.append가 분할상환 O(1)인 이유를 CPython 구현으로 설명하라.",
   "list는 객체 포인터의 동적 배열(ob_item, allocated)이다. 용량이 차면 현재 크기의 약 1/8 + 상수만큼 여유를 더 잡아 재할당(과할당)하므로, 재할당·복사가 기하급수적으로 드물어져 n번 append의 총비용이 O(n)이 된다. 반면 insert(0)·pop(0)은 뒤 요소를 모두 옮겨 O(n)이므로 deque를 쓴다."
  ],
  [
   "3.6의 compact dict 구조와 그 결과 삽입 순서가 유지되는 이유는?",
   "해시 테이블을 작은 정수 인덱스 배열(indices)과 (hash, key, value)를 삽입 순서로 쌓는 엔트리 배열(entries)로 분리했다. 희소한 쪽은 작은 정수만 담아 메모리가 20~25% 줄고, 순회는 촘촘한 엔트리 배열을 따라가므로 삽입 순서가 자연히 유지된다. 3.6에서는 구현 세부였고 3.7에서 언어 사양으로 보장됐다."
  ],
  [
   "키 공유 딕셔너리(PEP 412)란 무엇이고 어떤 이점이 있나?",
   "3.3 도입. 같은 클래스 인스턴스들의 __dict__가 키(속성 이름) 테이블을 공유하고 값만 인스턴스별로 가진다. 인스턴스가 많을 때 메모리를 크게 줄인다. 3.11부터는 인스턴스 네임스페이스를 지연 생성하고 키를 더 자유롭게 공유한다. __init__에서 같은 순서로 같은 속성을 만들면 공유가 잘 유지된다(구현 세부)."
  ],
  [
   "list·dict·set의 주요 연산 시간 복잡도를 말하라.",
   "list: 인덱싱·append O(1)(append는 분할상환), insert/pop(0)/in O(n), sort O(n log n). dict·set: 조회·삽입·삭제·in 평균 O(1), 최악 O(n)(해시 충돌). set의 합집합 O(len(s)+len(t)), 교집합 O(min(len(s), len(t))). deque: 양끝 추가·삭제 O(1), 중간 인덱싱 O(n)."
  ],
  [
   "3.7 이후에도 OrderedDict가 쓰이는 경우는?",
   "① move_to_end, popitem(last=False)로 순서를 조작하는 LRU 캐시 ② 순서까지 같은지 비교(OrderedDict끼리 ==는 순서 민감, dict는 무시) ③ 순서 재배치가 잦은 작업에 최적화된 구현. 단순 삽입 순서 유지만 필요하면 dict로 충분하다."
  ],
  [
   "3.15 frozendict(PEP 814)의 핵심 특성은?",
   "3.15 내장 불변 매핑. dict의 하위 클래스가 아니라 object를 직접 상속한다. 키와 값이 모두 해시 가능하면 해시 가능하고, 삽입 순서는 보존하지만 동등성·해시는 순서와 무관하다. dict와 == 비교, | 병합이 가능하고 |=는 새 frozendict를 만든다. isinstance(x, dict) 검사는 (dict, frozendict)나 collections.abc.Mapping으로 바꿔야 받아들인다."
  ]
 ],
 "notes": "## 1. list: 포인터 동적 배열\n- PyListObject = 요소 포인터 배열(ob_item) + 할당 용량(allocated). 요소 자체가 아니라 **참조만** 저장하므로 이질 타입을 담을 수 있지만, 수치 데이터는 객체마다 따로 있어 numpy 배열보다 메모리·캐시 효율이 낮다.\n- **과할당(over-allocation)**: 용량이 차면 대략 새 크기 + 새 크기/8 + 6을 4의 배수로 맞춘 만큼 잡는다(3.9 이후 list_resize, CPython 구현 세부). 재할당이 점점 드물어져 append는 **분할상환 O(1)**.\n- 앞쪽 insert(0, x)·pop(0)은 뒤 요소를 전부 옮겨 O(n) → 큐는 collections.deque.\n\n~~~python\nimport sys\nlst, sizes, prev = [], [], None\nfor i in range(70):\n    s = sys.getsizeof(lst)\n    if s != prev:\n        sizes.append((i, s)); prev = s\n    lst.append(i)\nprint([n for n, _ in sizes])      # → [0, 1, 5, 9, 17, 25, 33, 41, 53, 65]  재할당 시점(구현 세부)\nprint(len(sizes) < 15)            # → True  70번 append에 재할당은 소수\n~~~\n\n## 2. tuple\n- 불변·고정 크기 배열. 상수 튜플은 컴파일 시 하나의 상수로 접히고, 작은 튜플은 해제 후 재사용 목록(free list)에 보관된다(구현 세부). 요소가 모두 해시 가능하면 해시 가능 → dict 키, 다중 반환값, 레코드에 적합.\n\n## 3. dict: 해시 테이블\n- **개방 주소법** 해시 테이블. 슬롯 = hash & mask, 충돌 시 교란(perturb) 탐사로 다음 슬롯을 찾는다(lc-hash). 적재율이 약 2/3를 넘으면 더 큰 테이블로 재해시하고, 삭제는 더미(tombstone) 표시.\n- **compact dict(3.6)**: 희소한 **indices**(작은 정수 배열) + 촘촘한 **entries**(hash, key, value를 삽입 순서로). 메모리 20~25% 절감, 순회가 빨라짐, **삽입 순서 유지**가 부산물로 생겼고 **3.7에 언어 사양으로 보장**.\n- **키 공유 딕셔너리(PEP 412, 3.3)**: 같은 클래스 인스턴스의 __dict__가 키 테이블을 공유하고 값 배열만 따로 갖는다. 3.11: 인스턴스 네임스페이스 지연 생성·키 공유 확대, 키가 모두 str이면 해시를 저장하지 않아 크기 축소(64비트에서 dict.fromkeys('abcdefg') 352 → 272바이트).\n\n## 4. set\n- 값 없는 해시 테이블. 원소 검사 평균 O(1). frozenset은 불변·해시 가능. 집합 연산은 작은 쪽을 순회하도록 최적화되어 있다.\n\n| 연산 | list | dict / set | deque |\n|---|---|---|---|\n| 인덱싱 / 키 조회 | O(1) | 평균 O(1), 최악 O(n) | 양끝 O(1), 중간 O(n) |\n| 끝에 추가 | 분할상환 O(1) | 평균 O(1) | O(1) |\n| 앞에 추가·삭제 | O(n) | 해당 없음 | O(1) |\n| x in c | O(n) | 평균 O(1) | O(n) |\n| 정렬 | O(n log n) Timsort | sorted() 사용 | 해당 없음 |\n| 메모리 | 포인터 배열 | 해시 + 키 + 값 엔트리 | 64칸 블록의 연결 리스트 |\n\n~~~python\nimport timeit\nd = {'b': 1, 'a': 2}\nd['c'] = 3\ndel d['b']; d['b'] = 4                    # 삭제 후 재삽입은 맨 뒤로\nprint(list(d))                            # → ['a', 'c', 'b']\ndata = list(range(100_000))\ns = set(data)\nt_list = timeit.timeit(lambda: 99_999 in data, number=200)\nt_set = timeit.timeit(lambda: 99_999 in s, number=200)\nprint(t_list / t_set > 10)                # → True  (실측 비율은 환경마다 다름, 보통 수천 배)\nprint({1, 2, 3} & {2, 3, 4}, {1, 2} | {3})   # → {2, 3} {1, 2, 3}\n~~~\n\n## 5. collections 모듈\n- **deque**: 64칸 블록의 이중 연결 리스트(구현 세부) → 양끝 O(1). maxlen을 주면 링 버퍼(최근 N개 로그). rotate 지원. 문서상 양끝 append/pop은 스레드 안전.\n- **Counter**: dict 하위 클래스 다중집합. most_common(힙 사용), +, -, &, |, 3.10 total(), 3.15 ^(대칭 차).\n- **defaultdict**: 없는 키 조회 시 __missing__이 default_factory를 호출해 삽입.\n- **OrderedDict**: 3.7 이후에도 move_to_end·popitem(last=False)(LRU), 순서 민감 동등성 비교에 쓴다.\n- **ChainMap**: 여러 매핑을 순서대로 조회(설정 계층: CLI > 환경 변수 > 기본값). 쓰기는 첫 매핑에만.\n\n~~~python\nfrom collections import deque, Counter, defaultdict, OrderedDict, ChainMap\n\nrecent = deque(maxlen=3)\nfor e in 'abcde':\n    recent.append(e)\nprint(recent)                             # → deque(['c', 'd', 'e'], maxlen=3)\nc = Counter('mississippi')\nprint(c.most_common(2), c.total())        # → [('i', 4), ('s', 4)] 11\ngroups = defaultdict(list)\nfor word in ['ant', 'bee', 'ape']:\n    groups[word[0]].append(word)\nprint(dict(groups))                       # → {'a': ['ant', 'ape'], 'b': ['bee']}\nlru = OrderedDict(a=1, b=2, c=3)\nlru.move_to_end('a')                      # 최근 사용 → 뒤로\nlru.popitem(last=False)                   # 가장 오래된 것 제거\nprint(list(lru), OrderedDict(x=1, y=2) == OrderedDict(y=2, x=1))   # → ['c', 'a'] False\ncfg = ChainMap({'port': 9000}, {'port': 80, 'host': 'local'})\nprint(cfg['port'], cfg['host'])           # → 9000 local\n~~~\n\n## 6. 3.15 frozendict (PEP 814)와 최신 동향\n- **frozendict**(3.15, 2026.10 출시): 내장 불변 매핑. dict 하위 클래스가 아니며 object를 직접 상속. 키·값이 모두 해시 가능하면 해시 가능, 삽입 순서는 보존하지만 동등성·해시는 순서 무관. |로 병합 가능, |=는 새 객체 생성. copy(), json, pickle 등 표준 라이브러리가 지원한다.\n\n~~~python\n# Python 3.15\na = frozendict(x=1, y=2)\nb = frozendict(y=2, x=1)\nprint(a, a == b, hash(a) == hash(b))      # → frozendict({'x': 1, 'y': 2}) True True\nprint(a == {'x': 1, 'y': 2}, isinstance(a, dict))   # → True False\nprint(a | {'z': 3})                       # → frozendict({'x': 1, 'y': 2, 'z': 3})\ntry:\n    a['z'] = 3\nexcept TypeError as e:\n    print('TypeError:', e)                # → TypeError: 'frozendict' object does not support item assignment\ncache = {a: 'cached'}                     # 해시 가능 → dict 키로 사용\nprint(cache[b])                           # → cached\n~~~\n\n> 기술사 포인트: list는 \"포인터 동적 배열 + 과할당 → 분할상환 O(1)\", dict는 \"개방 주소 해시 테이블 + compact 구조 → 삽입 순서\"로 구현과 복잡도를 인과 관계로 연결해 쓰고, 복잡도 표로 마무리한다.\n> 견해: 자료구조 선택은 연산 빈도표에서 출발해야 한다. 멤버십 검사가 많으면 set, 양끝 큐는 deque, 공유 설정은 3.15 frozendict처럼 \"연산 패턴 → 구조\" 순으로 고르는 습관이 성능 문제의 대부분을 예방한다.",
 "sum": "list는 포인터 동적 배열로 과할당 덕분에 append가 분할상환 O(1)이고, dict는 개방 주소 해시 테이블로 3.6 compact 구조(indices + entries)에서 삽입 순서가 부산물로 생겨 3.7에 사양이 됐다. 키 공유 딕셔너리(PEP 412)·3.11 최적화로 인스턴스 메모리를 줄이고, collections(deque·Counter·defaultdict·OrderedDict·ChainMap)와 3.15 frozendict로 연산 패턴에 맞는 구조를 고른다.",
 "essay": {
  "q": "파이썬 내장 컬렉션에 대하여 가. list의 동적 배열 구현과 append의 분할상환 분석 나. dict의 해시 테이블 구현(compact dict, 삽입 순서 보장, 키 공유 딕셔너리) 다. 연산별 시간 복잡도와 collections 모듈·3.15 frozendict의 선택 기준을 설명하시오.",
  "intro": "내장 컬렉션의 구현을 알면 복잡도를 외우는 대신 추론할 수 있고, 연산 패턴에 맞는 자료구조를 근거 있게 선택할 수 있다.",
  "body": [
   "list: PyListObject(ob_item 포인터 배열, allocated), 과할당(약 n/8 + 상수)과 분할상환 O(1), 앞쪽 삽입 O(n), tuple의 불변·상수 폴딩",
   "dict: 개방 주소법·교란 탐사·적재율 2/3, 3.6 compact dict(indices + entries)와 3.7 삽입 순서 사양화, PEP 412 키 공유, 3.11 str 키 해시 미저장",
   "복잡도 표(list/dict/set/deque), set 연산 비용, collections 선택(deque 링 버퍼, Counter, defaultdict, OrderedDict LRU, ChainMap 설정 계층)",
   "3.15 frozendict(PEP 814): object 직속, 해시 가능 조건, 순서 무관 동등성, 공유 설정·캐시 키 용도"
  ],
  "concl": "연산 빈도표에서 출발해 구조를 고르고, 공유되는 데이터는 불변 컬렉션으로 두는 것이 성능과 안정성을 함께 얻는 설계 원칙이다.",
  "kw": [
   "동적 배열",
   "과할당",
   "분할상환",
   "개방 주소법",
   "compact dict",
   "삽입 순서",
   "PEP 412",
   "deque",
   "frozendict"
  ]
 },
 "rel": [
  "lc-hash",
  "rt-memory",
  "rt-algorithms"
 ]
},
{
 "id": "lc-hash",
 "s": "lc",
 "area": "객체 모델",
 "title": "해시와 동등성 계약",
 "kw": [
  "__hash__/__eq__ 계약",
  "해시 불가(unhashable)",
  "__hash__ = None",
  "개방 주소법",
  "PYTHONHASHSEED",
  "SipHash",
  "해시 DoS",
  "dataclass frozen"
 ],
 "cues": [
  [
   "__hash__와 __eq__ 사이의 계약은 무엇이며 어기면 어떻게 되나?",
   "a == b이면 반드시 hash(a) == hash(b)여야 하고(역은 성립하지 않아도 됨, 충돌 허용), 해시는 객체 수명 동안 변하지 않아야 한다. 어기면 dict·set이 해시로 버킷을 먼저 찾기 때문에, 같은 값의 키를 넣어도 찾지 못하거나 같은 값이 중복 저장된다."
  ],
  [
   "__eq__만 정의하면 해시 불가가 되는 이유와 대처법은?",
   "파이썬 3은 클래스가 __eq__를 정의하고 __hash__를 정의하지 않으면 __hash__ = None으로 설정한다. 상속받은 id 기반 해시는 새 동등성과 계약을 깨기 때문이다. 불변이라면 동등성에 쓰는 필드로 hash((self.a, self.b))를 구현하고, 부모 해시를 그대로 쓰려면 __hash__ = Parent.__hash__를 명시한다."
  ],
  [
   "가변 객체(list, dict)가 해시 불가인 이유는?",
   "값 기반 해시를 쓰면서 내용이 바뀌면 해시도 바뀐다. 이미 테이블에 들어간 키는 옛 해시 위치에 남아 있으므로 같은 값으로 조회해도 다른 버킷을 보게 되어 찾을 수 없다. 그래서 내장 가변 컨테이너는 __hash__가 None이고, 키로 쓰려면 tuple·frozenset·frozendict(3.15)로 바꾼다."
  ],
  [
   "CPython dict는 해시 충돌을 어떻게 해결하는가?",
   "개방 주소법을 쓴다. 첫 슬롯은 hash & mask이고, 충돌하면 i = (5*i + 1 + perturb) & mask, perturb >>= 5 식의 교란 탐사로 다음 슬롯을 고른다. 해시의 상위 비트가 점차 반영되어 클러스터링을 줄이고 결국 모든 슬롯을 방문한다. 조회 시 해시 일치 → 동일성(is) → __eq__ 순으로 비교한다(구현 세부)."
  ],
  [
   "해시 랜덤화(PYTHONHASHSEED)가 도입된 배경과 부작용은?",
   "2011년 공개된 해시 충돌 DoS(공격자가 같은 해시의 키를 대량 전송해 dict 연산을 O(n^2)로 만듦) 대응이다. 3.3부터 str·bytes 해시에 프로세스별 무작위 시드가 기본 적용되고, 3.4 PEP 456으로 SipHash24, 3.11부터 siphash13을 쓴다. 부작용으로 set 순회 순서가 실행마다 달라지므로 재현이 필요하면 sorted를 쓰거나 PYTHONHASHSEED를 고정한다."
  ],
  [
   "dataclass에서 eq·frozen·unsafe_hash 조합에 따라 __hash__는 어떻게 정해지나?",
   "eq=True, frozen=True면 필드 기반 __hash__를 생성한다. eq=True, frozen=False(기본)면 __hash__ = None(해시 불가). eq=False면 손대지 않아 부모(object면 id 기반) 해시를 쓴다. unsafe_hash=True는 가변이어도 강제로 생성하며, 명시적 __hash__와 함께 쓰면 TypeError다."
  ]
 ],
 "notes": "## 1. 계약: 동등하면 해시가 같다\n- 규칙 ① a == b ⇒ hash(a) == hash(b) (역은 아님 — 충돌은 허용) ② 해시는 객체 수명 동안 불변 ③ __eq__는 반사·대칭·추이성을 지킨다.\n- 기본값: object.__eq__는 is, object.__hash__는 id 기반 → 모든 인스턴스가 서로 다르고 해시 가능.\n- **__eq__만 정의하면 __hash__ = None**이 자동 설정되어 해시 불가가 된다. 상속받은 id 해시가 새 동등성과 계약을 깨기 때문이다.\n- **가변 객체는 해시 불가**: 내용이 바뀌면 해시가 바뀌어, 테이블에 들어간 키를 다시 찾을 수 없다. list·dict·set·bytearray의 __hash__는 None.\n\n~~~python\nclass P:\n    def __init__(self, x, y): self.x, self.y = x, y\n    def __eq__(self, o):\n        return isinstance(o, P) and (self.x, self.y) == (o.x, o.y)\n\nprint(P.__hash__)                         # → None  (__eq__만 정의 → 해시 불가)\ntry:\n    {P(1, 2)}\nexcept TypeError as e:\n    print('TypeError:', e)                # 3.13 → TypeError: unhashable type: 'P'\n\nclass Q(P):\n    __slots__ = ()\n    def __hash__(self):                   # 동등성에 쓰는 필드와 같은 필드로\n        return hash((self.x, self.y))\n\nprint(len({Q(1, 2), Q(1, 2), Q(2, 1)}))   # → 2\nprint(hash(1) == hash(1.0) == hash(True), len({1, 1.0, True}))   # → True 1\n~~~\n\n## 2. 해시 테이블 내부 (CPython 구현 세부)\n- 슬롯 = hash & mask(테이블 크기 2의 거듭제곱 - 1). 충돌 시 **교란 탐사**: i = (5*i + 1 + perturb) & mask, perturb >>= 5. 상위 비트가 점차 반영되어 연속 정수 같은 패턴에서도 클러스터링이 적고, 결국 모든 슬롯을 방문한다.\n- 조회 순서: 저장된 해시 비교 → **동일성(is)** → __eq__. 그래서 nan in [nan]은 True이고, 비싼 __eq__는 해시가 같을 때만 불린다.\n- **수치 해시 통일**: 값이 같은 int·float·Fraction·Decimal은 해시가 같다. 64비트에서 소수 2**61 - 1을 법으로 한 잉여(sys.hash_info.modulus). hash(-1)은 -2(C API에서 -1이 오류 신호라서), inf는 314159, NaN은 3.10부터 객체 정체성 기반.\n\n| 객체 | 해시 방식 | 실행마다 같은가 |\n|---|---|---|\n| int, float, Fraction, Decimal | 값의 2**61-1 잉여(값이 같으면 해시 같음) | 같음 |\n| str, bytes | siphash13 + 무작위 시드(3.11~) | 다름(PYTHONHASHSEED로 고정 가능) |\n| tuple, frozenset, frozendict | 요소 해시를 조합 | 요소에 따름 |\n| object 기본 | id 기반 | 다름 |\n| list, dict, set | 해시 불가(__hash__ = None) | — |\n\n~~~python\nimport sys\nfrom fractions import Fraction\nfrom decimal import Decimal\nprint(sys.hash_info.modulus == 2 ** 61 - 1)       # → True  (64비트 빌드)\nprint(hash(-1), hash(-2), hash(float('inf')))      # → -2 -2 314159\nprint(hash(0.5) == hash(Fraction(1, 2)) == hash(Decimal('0.5')))   # → True\nprint(hash(2 ** 61 - 1), hash(2 ** 61))            # → 0 1\nk = [1, 2]\nd = {tuple(k): 'ok'}\nk.append(3)                                        # 원본 리스트가 바뀌어도 키(튜플)는 안전\nprint(d[(1, 2)])                                   # → ok\n~~~\n\n## 3. 해시 랜덤화와 해시 DoS\n- 2011년 말 공개된 **해시 플러딩**: 같은 해시를 갖는 키 수천 개를 POST 파라미터 등으로 보내면 dict 삽입이 충돌 체인을 따라 O(n^2)가 되어 CPU를 고갈시킨다.\n- 대응: **3.3부터 str·bytes 해시 무작위화 기본 활성**(프로세스 시작 시 시드, PYTHONHASHSEED로 고정·비활성 가능) → **3.4 PEP 456 SipHash24**(키 있는 암호학적 해시) → **3.11 siphash13**(비슷한 보안, 긴 입력에서 더 빠름).\n- 정수 해시는 무작위화되지 않는다. 외부 입력으로 대량의 정수 키를 받는 서비스는 입력 개수 제한이 여전히 필요하다.\n- 부작용: set·dict 키가 문자열일 때 set 순회 순서가 실행마다 다르다 → 테스트·출력 재현이 필요하면 sorted() 또는 PYTHONHASHSEED=0.\n\n~~~python\nimport os, subprocess, sys\ncode = \"print(hash('platform'), hash(12345))\"\ndef run(seed):\n    env = dict(os.environ, PYTHONHASHSEED=seed)   # -I/-E로 실행하면 환경 변수가 무시되므로 주의\n    return subprocess.run([sys.executable, '-c', code], env=env,\n                          capture_output=True, text=True).stdout.split()\na, b, c = run('1'), run('2'), run('1')\nprint(a[0] == c[0], a[0] != b[0])         # → True True  (같은 시드 → 같은 str 해시)\nprint(a[1] == b[1] == '12345')            # → True  (정수 해시는 시드와 무관)\nprint(sys.hash_info.algorithm)            # → siphash13\n~~~\n\n## 4. 사용자 정의 키 설계와 dataclass\n- 원칙: ① 동등성에 쓰는 필드 = 해시에 쓰는 필드 ② 그 필드는 불변 ③ 다른 타입이면 __eq__에서 NotImplemented 반환 ④ hash(튜플)로 조합.\n- dataclass 규칙: eq·frozen이 모두 True면 __hash__ 생성, eq=True·frozen=False면 __hash__ = None, eq=False면 부모 해시 유지. unsafe_hash=True는 강제 생성(논리적으로 불변일 때만), 명시적 __hash__와 같이 쓰면 TypeError.\n\n~~~python\nfrom dataclasses import dataclass, field\n\n@dataclass\nclass A: x: int\n@dataclass(frozen=True)\nclass B: x: int\n@dataclass(eq=False)\nclass C: x: int\n@dataclass(unsafe_hash=True)\nclass D: x: int\n@dataclass(frozen=True)\nclass E: tags: list = field(default_factory=list)\n\nfor cls in (A, B, C, D):\n    h = cls.__hash__\n    print(cls.__name__, 'None' if h is None else ('object' if h is object.__hash__ else 'generated'))\n# → A None / B generated / C object / D generated  (각 줄에 출력)\ntry:\n    hash(E())                             # frozen이어도 가변 필드는 해시 불가\nexcept TypeError as e:\n    print('TypeError:', e)                # → TypeError: unhashable type: 'list'\n~~~\n\n## 5. 버전별 변화·최신 동향\n- 3.3: 해시 무작위화 기본 활성, PEP 412 키 공유. 3.4: PEP 456 SipHash. 3.10: NaN 해시가 객체 정체성 기반.\n- 3.11: siphash13 기본. 3.14: 해시 불가 객체를 dict/set에 넣을 때 오류 메시지 개선(\"cannot use 'list' as a dict key (unhashable type: 'list')\").\n- 3.15: frozendict(PEP 814) — 키·값이 해시 가능하면 해시 가능, 순서와 무관한 해시.\n\n> 기술사 포인트: 계약(a==b ⇒ hash 같음, 불변) → 위반 시 증상 → 내부(개방 주소·교란 탐사·is 우선 비교) → 보안(해시 DoS, 3.3 무작위화·SipHash) 순으로 쓰면 \"정확성·성능·보안\"을 모두 아우르는 답안이 된다.\n> 견해: 키 객체는 frozen dataclass나 튜플로 \"불변 값 객체\"로 만들고, 외부 입력 키 수에 상한을 두는 것이 해시 기반 자료구조의 정확성과 가용성을 함께 지키는 실무 기준이다.",
 "sum": "해시 계약은 a == b면 hash가 같고 해시가 수명 동안 불변이어야 한다는 것이며, 그래서 __eq__만 정의하면 __hash__ = None이 되고 가변 객체는 해시 불가다. CPython dict는 개방 주소법·교란 탐사로 충돌을 해결하고, 해시 DoS 대응으로 3.3부터 str·bytes 해시를 무작위화(3.4 SipHash, 3.11 siphash13)한다. 사용자 정의 키는 불변 필드로 동등성과 해시를 일치시키고 dataclass(frozen=True)를 활용한다.",
 "essay": {
  "q": "파이썬의 해시와 동등성 계약에 대하여 가. __hash__/__eq__ 계약과 가변 객체가 해시 불가인 이유 나. CPython 해시 테이블의 충돌 해결 방식 다. 해시 DoS와 해시 랜덤화(PYTHONHASHSEED, SipHash), 사용자 정의 키 설계 지침을 설명하시오.",
  "intro": "dict·set의 정확성과 성능, 그리고 가용성(해시 DoS 방어)은 모두 해시와 동등성 계약 위에 서 있다.",
  "body": [
   "계약: a==b ⇒ hash(a)==hash(b), 수명 동안 불변, 역은 불필요(충돌 허용), __eq__만 정의 시 __hash__=None, 가변 키 변경 시 조회 실패",
   "개방 주소법: hash & mask, 교란 탐사(5*i + 1 + perturb, perturb >>= 5), 해시 → is → __eq__ 비교 순서, 수치 해시 통일(2**61-1, hash(-1)=-2)",
   "해시 DoS(2011)와 3.3 무작위화, 3.4 PEP 456 SipHash24, 3.11 siphash13, 정수 해시는 비무작위, 순회 순서 비결정성과 PYTHONHASHSEED",
   "키 설계: 동등성 필드 = 해시 필드, 불변성, NotImplemented, dataclass eq/frozen/unsafe_hash 규칙, 3.15 frozendict"
  ],
  "concl": "키는 불변 값 객체로 설계하고 외부 입력 키 수를 제한하는 것이 해시 자료구조의 정확성과 가용성을 동시에 지키는 기준이다.",
  "kw": [
   "해시 계약",
   "__hash__ = None",
   "해시 불가",
   "개방 주소법",
   "교란 탐사",
   "PYTHONHASHSEED",
   "SipHash",
   "해시 DoS",
   "frozen"
  ]
 },
 "rel": [
  "lc-collections",
  "lc-dataclass",
  "eg-security"
 ]
}
);
