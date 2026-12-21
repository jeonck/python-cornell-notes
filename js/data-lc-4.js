/* 파이썬 코딩 코넬 노트 데이터 (lc4) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "lc-class",
 "s": "lc",
 "area": "클래스와 OOP",
 "title": "클래스와 인스턴스",
 "kw": [
  "클래스 객체",
  "인스턴스 __dict__",
  "바운드 메서드",
  "classmethod",
  "staticmethod",
  "property",
  "__new__ vs __init__",
  "네임 맹글링"
 ],
 "cues": [
  [
   "class 문을 실행하면 내부적으로 무슨 일이 일어나는가?",
   "① 클래스 본문을 별도 네임스페이스(dict)에서 위에서 아래로 실행 ② 그 결과 네임스페이스와 이름·기반 클래스를 메타클래스(기본 type)에 넘겨 type(name, bases, ns)로 클래스 객체 생성 ③ 그 객체를 이름에 바인딩. 즉 클래스도 런타임에 만들어지는 일급 객체다."
  ],
  [
   "a.method 와 A.method 는 각각 무엇이고, a.method is a.method 가 False인 이유는?",
   "함수는 __get__을 가진 비데이터 디스크립터다. A.method는 함수 그 자체, a.method는 접근할 때마다 함수.__get__(a, A)가 새로 만드는 바운드 메서드 객체(__self__=a, __func__=함수)라서 매번 다른 객체다. CPython은 a.method() 호출 패턴에서 바운드 메서드 생성을 생략하는 최적화를 한다(구현 세부)."
  ],
  [
   "인스턴스 메서드·@classmethod·@staticmethod 의 첫 인자와 대표 용도는?",
   "인스턴스 메서드는 self(인스턴스)를 받아 상태를 다룬다. classmethod는 cls(호출한 클래스, 하위 클래스면 하위 클래스)를 받아 from_json 같은 대체 생성자에 쓴다. staticmethod는 암묵 인자가 없어 클래스 네임스페이스에 둔 순수 함수다."
  ],
  [
   "__new__ 와 __init__ 의 차이와 __new__가 꼭 필요한 경우는?",
   "__new__(cls, ...)는 인스턴스를 만들어 반환하는 생성자(암묵적 staticmethod), __init__(self, ...)는 만들어진 인스턴스를 초기화하고 None을 반환한다. __new__가 cls의 인스턴스가 아닌 것을 반환하면 __init__은 호출되지 않는다. int·str·tuple 같은 불변 타입 상속, 인스턴스 캐싱·싱글턴에 __new__가 필요하다."
  ],
  [
   "클래스 속성에 가변 객체(list)를 두면 생기는 함정은?",
   "클래스 속성은 모든 인스턴스가 공유하므로 self.items.append(x)는 클래스의 리스트를 변경해 모든 인스턴스에 보인다. 반면 self.items = [...] 대입은 인스턴스 __dict__에 새 이름을 만들어 가린다(shadowing). 인스턴스별 상태는 __init__에서 만든다."
  ],
  [
   "__x 같은 이중 밑줄 이름의 네임 맹글링은 무엇이고 목적은?",
   "클래스 본문 안의 __x는 컴파일 시 _클래스명__x로 바뀐다. 목적은 접근 차단(private)이 아니라 하위 클래스가 같은 이름을 써도 충돌하지 않게 하는 것이다. 외부에서 obj._A__x로 여전히 접근 가능하며, 단일 밑줄 _x는 \"내부용\" 관례일 뿐이다."
  ]
 ],
 "notes": "## 1. 개념: 클래스도 객체다\n- class 문은 선언이 아니라 **실행되는 문장**이다. 본문을 새 네임스페이스에서 실행한 뒤 type(name, bases, ns)를 호출해 클래스 객체를 만들고 이름에 바인딩한다.\n- 그래서 클래스는 변수에 담고, 함수 인자로 넘기고, 함수 안에서 동적으로 만들 수 있다(팩토리, 플러그인 등록).\n- 속성은 두 층에 저장된다.\n  - 인스턴스 속성: obj.__dict__ (일반 dict)\n  - 클래스 속성·메서드: Cls.__dict__ (읽기 전용 mappingproxy — 직접 수정은 막고 setattr(Cls, ...)로만 변경)\n- obj.x 조회는 대략 \"인스턴스 __dict__ → 클래스와 그 MRO\" 순서이고, 정확한 우선순위는 디스크립터 규칙이 결정한다(lc-descriptor 참고).\n\n~~~python\nclass Counter:\n    shared = []          # 클래스 속성: 모든 인스턴스가 공유\n    def __init__(self):\n        self.own = []    # 인스턴스 속성\n\na, b = Counter(), Counter()\na.shared.append(1)       # 클래스의 리스트를 변경\na.own.append(1)\nprint(b.shared, b.own)                 # → [1] []\na.shared = ['가림']                    # 인스턴스 __dict__에 새 이름 생성\nprint(Counter.shared, a.__dict__)      # → [1] {'own': [1], 'shared': ['가림']}\nprint(type(Counter.__dict__).__name__) # → mappingproxy\nDyn = type('Dyn', (), {'x': 42})       # class 문과 같은 일을 함수 호출로\nprint(Dyn().x, type(Dyn) is type)      # → 42 True\n~~~\n\n## 2. 바운드 메서드는 어떻게 생기나\n- 클래스 본문의 def는 그냥 함수 객체를 만든다. 함수는 __get__을 가진 **비데이터 디스크립터**라서 인스턴스를 통해 꺼낼 때 __get__(obj, type)이 호출되어 바운드 메서드(__self__, __func__ 보유)를 돌려준다.\n- self는 키워드가 아니라 관례적 이름이다. a.f(1)은 결국 A.f(a, 1)과 같다.\n- 접근할 때마다 새 바운드 메서드가 생기므로 a.f is a.f는 False, a.f == a.f는 True다.\n- CPython 구현 세부(언어 사양 아님): a.f() 호출 패턴은 바이트코드 수준에서 바운드 메서드 객체를 만들지 않고 함수와 self를 스택에 바로 올린다(3.7 LOAD_METHOD 도입, 3.12에서 LOAD_ATTR에 통합).\n\n| 구분 | 첫 인자 | 클래스로 호출 | 인스턴스로 호출 | 대표 용도 |\n|---|---|---|---|---|\n| 인스턴스 메서드 | self | A.f(a) 처럼 직접 전달 | 자동 바인딩 | 상태 조작 |\n| @classmethod | cls | cls=A 자동 | cls=type(a) 자동 | 대체 생성자, 하위 클래스 인식 팩토리 |\n| @staticmethod | 없음 | 그냥 함수 | 그냥 함수 | 클래스에 묶인 유틸 함수 |\n| property | self | 디스크립터 객체 반환 | 게터 호출 결과 | 계산 속성, 검증 |\n\n~~~python\nimport json\n\nclass Point:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n    @classmethod\n    def from_json(cls, s):            # 대체 생성자: cls 덕분에 하위 클래스도 그대로 동작\n        d = json.loads(s)\n        return cls(d['x'], d['y'])\n    @staticmethod\n    def dist2(dx, dy):\n        return dx * dx + dy * dy\n    def norm2(self):\n        return self.dist2(self.x, self.y)\n\nclass Point3(Point):\n    pass\n\np = Point3.from_json('{\"x\": 3, \"y\": 4}')\nprint(type(p).__name__, p.norm2())    # → Point3 25\nprint(p.norm2 is p.norm2, p.norm2 == p.norm2)   # → False True\nprint(p.norm2.__self__ is p, p.norm2.__func__ is Point.norm2)  # → True True\nprint(Point.norm2(p) == p.norm2())    # → True\n~~~\n\n## 3. property: 공개 속성 인터페이스를 유지한 채 검증 추가\n- 파이썬은 처음엔 공개 속성으로 시작하고, 검증이 필요해지면 property로 바꾼다. 호출 측 코드(obj.celsius = 10)는 그대로라서 자바식 getX/setX가 필요 없다.\n- property는 __get__·__set__·__delete__를 모두 가진 **데이터 디스크립터**라 인스턴스 __dict__에 같은 이름이 있어도 이긴다. 세터를 정의하지 않으면 대입 시 AttributeError가 난다.\n\n~~~python\nclass Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius            # 세터를 거쳐 검증됨\n    @property\n    def celsius(self):\n        return self._c\n    @celsius.setter\n    def celsius(self, v):\n        if v < -273.15:\n            raise ValueError('절대영도 미만')\n        self._c = v\n    @property\n    def fahrenheit(self):                 # 읽기 전용 계산 속성\n        return self._c * 9 / 5 + 32\n\nt = Temperature(100)\nprint(t.fahrenheit)                       # → 212.0\nfor action in (lambda: setattr(t, 'celsius', -300), lambda: setattr(t, 'fahrenheit', 1)):\n    try:\n        action()\n    except (ValueError, AttributeError) as e:\n        print(type(e).__name__)           # → ValueError / AttributeError\n~~~\n\n## 4. __new__ vs __init__\n- 인스턴스 생성 호출 Cls(...)는 type.__call__이 처리한다: ① obj = Cls.__new__(Cls, ...) ② isinstance(obj, Cls)이면 obj.__init__(...) ③ obj 반환.\n- 불변 타입(int, str, tuple, frozenset)은 값이 생성 시점에 정해지므로 __init__에서는 바꿀 수 없다. 값을 가공하려면 __new__를 재정의해야 한다.\n\n~~~python\nclass Even(int):\n    def __new__(cls, n):\n        return super().__new__(cls, n - n % 2)   # 값은 __new__에서 결정\n\nclass Weird:\n    def __new__(cls):\n        return 'not an instance'                 # cls 인스턴스가 아님\n    def __init__(self):\n        print('호출 안 됨')\n\nprint(Even(7), isinstance(Even(7), int))   # → 6 True\nprint(Weird())                             # → not an instance\n~~~\n\n## 5. 캡슐화 관례와 네임 맹글링\n- _x: \"내부 구현이니 건드리지 말 것\"이라는 관례. from m import * 대상에서도 빠진다.\n- __x(뒤쪽 밑줄 두 개 없음): 컴파일러가 _클래스명__x로 바꾼다. 상속 계층에서 이름 충돌 방지가 목적이며 보안 장치가 아니다.\n- __x__: 파이썬이 예약한 특수 이름. 직접 만들지 않는다.\n\n## 6. 버전별 변화·최신 동향\n- 3.12: 메서드 로딩 최적화가 LOAD_ATTR로 통합(CPython 구현 세부).\n- 3.13: 클래스에 __static_attributes__(메서드에서 self.X로 대입한 이름들의 튜플)와 __firstlineno__ 추가. property에 __name__ 속성 추가. classmethod가 property 같은 다른 디스크립터를 감싸는 기능 제거(3.11에서 폐기 예고).\n- 3.14: 클래스 어노테이션이 지연 평가(PEP 649·749)되어 Cls.__annotations__는 처음 접근할 때 계산된다. 도구 코드는 annotationlib.get_annotations 사용 권장.\n\n> 기술사 포인트: \"클래스=실행되는 문장이 만든 객체\", \"메서드=함수 디스크립터가 만든 바인딩\"이라는 두 원리로 classmethod·property·바운드 메서드를 한 줄기로 설명하면 암기형 답안과 차별화된다.",
 "sum": "클래스는 class 문이 실행될 때 type(name, bases, ns)로 만들어지는 일급 객체이고, 인스턴스 속성은 obj.__dict__, 클래스 속성은 mappingproxy에 저장된다. 메서드는 함수가 비데이터 디스크립터라서 인스턴스 접근 시 바운드 메서드로 바뀌며, classmethod(대체 생성자)·staticmethod·property(검증)는 같은 디스크립터 원리의 변형이다. __new__는 인스턴스를 만들고 __init__은 초기화하며, 불변 타입 상속에는 __new__가 필요하다.",
 "essay": {
  "q": "파이썬의 클래스와 인스턴스에 대하여 가. 클래스 객체의 생성 과정과 속성 저장 구조 나. 바운드 메서드·classmethod·staticmethod·property의 동작 원리와 비교 다. __new__와 __init__의 역할 분담 및 설계 시 고려사항을 설명하시오.",
  "intro": "파이썬의 클래스는 실행 시점에 만들어지는 일급 객체이며, 메서드 바인딩은 디스크립터 프로토콜로 구현된다.",
  "body": [
   "class 문 실행 → 본문 네임스페이스 → type(name, bases, ns) 호출 → 이름 바인딩, 인스턴스 __dict__와 클래스 mappingproxy의 2층 저장, 가변 클래스 속성 공유 함정",
   "함수=비데이터 디스크립터 → 바운드 메서드(__self__, __func__), classmethod는 cls 바인딩으로 대체 생성자, staticmethod는 바인딩 없음, property는 데이터 디스크립터로 검증·계산 속성(비교표)",
   "type.__call__ → __new__(생성) → isinstance 확인 후 __init__(초기화), 불변 타입 상속·캐싱·싱글턴에 __new__, 네임 맹글링은 충돌 방지 목적",
   "버전 동향: 3.13 __static_attributes__·property.__name__, classmethod 디스크립터 체이닝 제거, 3.14 어노테이션 지연 평가"
  ],
  "concl": "공개 속성으로 시작해 필요할 때 property로 바꾸는 점진적 캡슐화가 파이썬다운 설계이며, __new__ 재정의는 불변 타입 등 꼭 필요한 경우로 한정해야 한다.",
  "kw": [
   "type(name, bases, ns)",
   "__dict__",
   "mappingproxy",
   "바운드 메서드",
   "디스크립터",
   "classmethod",
   "property",
   "__new__",
   "네임 맹글링"
  ]
 },
 "rel": [
  "lc-descriptor",
  "lc-metaclass",
  "lc-object"
 ]
},
{
 "id": "lc-mro",
 "s": "lc",
 "area": "클래스와 OOP",
 "title": "상속·MRO·추상 클래스",
 "kw": [
  "C3 선형화",
  "__mro__",
  "super()",
  "협력적 다중 상속",
  "믹스인",
  "abc.ABC",
  "가상 서브클래스",
  "Protocol"
 ],
 "cues": [
  [
   "C3 선형화로 MRO를 계산하는 규칙은?",
   "L[C] = C + merge(L[B1], ..., L[Bn], [B1, ..., Bn]). merge는 각 리스트의 첫 원소(head) 중 다른 어떤 리스트의 꼬리(tail, 첫 원소 제외 부분)에도 없는 것을 골라 결과에 붙이고 모든 리스트에서 지우기를 반복한다. 고를 수 없으면 일관된 MRO가 없어 TypeError. 결과는 지역 우선순위(기반 클래스 나열 순서)와 단조성을 보장한다."
  ],
  [
   "super()는 \"부모 클래스\"를 호출하는가?",
   "아니다. super()는 type(self).__mro__에서 현재 클래스 다음에 오는 클래스로 위임한다. 그래서 다중 상속에서는 형제 클래스로 넘어갈 수 있다. 인자 없는 super()는 컴파일러가 넣는 __class__ 셀과 메서드의 첫 인자로 super(__class__, self)를 만든다(3.0, PEP 3135)."
  ],
  [
   "협력적 다중 상속이 제대로 동작하기 위한 관례 3가지는?",
   "① 모든 클래스가 같은 메서드에서 super()를 호출해 사슬을 잇는다 ② 자기 인자만 소비하고 나머지는 **kwargs로 넘긴다 ③ 사슬 끝에 object까지 전달해도 안전한 루트 클래스(남은 인자가 없도록)를 둔다. 한 클래스라도 부모를 직접 호출(Base.__init__(self))하면 다이아몬드에서 중복·누락 호출이 생긴다."
  ],
  [
   "abc.ABC와 @abstractmethod는 언제 무엇을 막는가?",
   "ABCMeta가 클래스 생성 시 구현되지 않은 추상 메서드 이름을 __abstractmethods__에 모으고, 이것이 비어 있지 않으면 인스턴스화할 때 TypeError를 낸다. 즉 정의 시점이 아니라 인스턴스 생성 시점에 막는다. 하위 클래스가 모두 구현하면 생성 가능하다."
  ],
  [
   "가상 서브클래스(register)와 __subclasshook__의 차이는?",
   "ABC.register(C)는 C를 MRO에 넣지 않고 isinstance/issubclass만 True로 만든다(메서드 구현 여부도 검사 안 함). __subclasshook__은 issubclass 판정 로직 자체를 재정의해 collections.abc.Iterable처럼 __iter__ 존재만으로 자동 인정하는 구조적 판정을 구현한다."
  ],
  [
   "ABC와 typing.Protocol의 차이(명목 vs 구조적)는?",
   "ABC는 상속이나 register로 명시해야 하위 타입이 되는 명목적 서브타이핑이다. Protocol(PEP 544, 3.8)은 필요한 메서드·속성을 갖추기만 하면 상속 없이 호환되는 구조적 서브타이핑(정적 덕 타이핑)이며 주로 정적 타입 검사기가 쓴다. @runtime_checkable을 붙이면 isinstance가 가능하지만 멤버 존재만 보고 시그니처는 검사하지 않는다."
  ]
 ],
 "notes": "## 1. 개념: 상속과 메서드 결정 순서(MRO)\n- 파이썬은 다중 상속을 허용한다. 속성을 찾을 때 클래스 하나가 아니라 **선형화된 클래스 목록** Cls.__mro__를 앞에서부터 훑는다.\n- 2.3부터(신형 클래스) MRO는 **C3 선형화**로 계산한다. C3는 두 성질을 보장한다.\n  - 지역 우선순위: class D(B, C)이면 B가 C보다 앞.\n  - 단조성: 하위 클래스의 MRO는 각 부모 MRO의 상대 순서를 깨지 않는다.\n- 계산식: L[C] = C + merge(L[B1], ..., L[Bn], [B1, ..., Bn]). merge는 \"다른 리스트의 꼬리에 없는 head\"를 반복해서 뽑는다. 뽑을 수 없으면 TypeError.\n\n## 2. 다이아몬드와 super()의 실제 의미\n- super()는 \"부모\"가 아니라 **type(self).__mro__에서 현재 클래스의 다음 클래스**다. 같은 B 클래스 안의 super()라도 인스턴스가 D면 다음은 C가 된다.\n- 인자 없는 super()는 컴파일러가 메서드에 넣는 __class__ 셀과 첫 인자를 써서 super(__class__, self)를 만든다(PEP 3135).\n\n~~~python\nclass Base:\n    def __init__(self, **kw):\n        assert not kw, f'처리 안 된 인자: {kw}'   # 사슬의 끝: 남은 인자가 없어야 함\n        print('Base')\n        super().__init__()\n\nclass Logged(Base):\n    def __init__(self, *, log=False, **kw):\n        print('Logged', log)\n        super().__init__(**kw)                   # 자기 인자만 소비하고 나머지 전달\n\nclass Cached(Base):\n    def __init__(self, *, size=0, **kw):\n        print('Cached', size)\n        super().__init__(**kw)\n\nclass Service(Logged, Cached):\n    pass\n\nprint([c.__name__ for c in Service.__mro__])\n# → ['Service', 'Logged', 'Cached', 'Base', 'object']\nService(log=True, size=8)\n# → Logged True / Cached 8 / Base   (Logged의 super()가 형제인 Cached로 감)\n~~~\n\n- C3 계산 예: L[Logged] = [Logged, Base, object], L[Cached] = [Cached, Base, object]. merge 결과 Logged → (Base는 L[Cached]의 꼬리에 있으므로 보류) Cached → Base → object.\n\n~~~python\nclass X: pass\nclass Y: pass\nclass A(X, Y): pass\nclass B(Y, X): pass\ntry:\n    class C(A, B): pass            # A는 X<Y, B는 Y<X를 요구 → 모순\nexcept TypeError as e:\n    print(type(e).__name__, str(e).split(' for ')[0])\n# → TypeError Cannot create a consistent method resolution order (MRO)\n~~~\n\n## 3. 믹스인과 상속 vs 조합\n- 믹스인: 단독으로 인스턴스화하지 않고 기능 한 가지(JSON 직렬화, 비교, 로깅)를 끼워 넣는 작은 클래스. 상태(__init__)를 갖지 않거나 협력적 super()를 지키는 것이 안전하다. MRO상 왼쪽에 둔다: class View(LoginRequiredMixin, BaseView).\n- 상속은 \"is-a\"와 구현 재사용을 함께 묶어 결합도가 높다. 부모의 내부 호출 구조에 하위 클래스가 의존하는 \"깨지기 쉬운 기반 클래스\" 문제가 생긴다.\n- 조합(has-a, 위임)은 부품을 바꿔 끼우기 쉽고 테스트 대역을 넣기 좋다. 원칙: 다형성이 필요하면 인터페이스(ABC/Protocol), 재사용만 필요하면 조합.\n\n## 4. 추상 기반 클래스(abc)\n- class Repo(abc.ABC)는 metaclass=ABCMeta와 같다. @abstractmethod가 남아 있으면 **인스턴스화 시점**에 TypeError.\n- register(): 상속 없이 isinstance/issubclass를 True로 만드는 가상 서브클래스. MRO에 들어가지 않으므로 ABC의 구현 메서드를 물려받지 못하고, 추상 메서드 구현 여부도 검사하지 않는다.\n- __subclasshook__: issubclass 판정을 직접 정의. collections.abc.Iterable·Sized·Hashable 등이 이 방식으로 \"메서드가 있으면 인정\"한다.\n\n~~~python\nimport abc\nfrom collections.abc import Iterable\n\nclass Repo(abc.ABC):\n    @abc.abstractmethod\n    def get(self, key): ...\n    def get_or(self, key, default):          # 템플릿 메서드: 추상 메서드 위에 구현\n        try:\n            return self.get(key)\n        except KeyError:\n            return default\n\nclass DictRepo(Repo):\n    def __init__(self): self.d = {}\n    def get(self, key): return self.d[key]\n\ntry:\n    Repo()\nexcept TypeError as e:\n    print('TypeError:', 'abstract' in str(e))   # → TypeError: True\nprint(DictRepo().get_or('k', 0))                # → 0\n\nclass Legacy:                                    # 상속 안 함\n    def get(self, key): return 1\nRepo.register(Legacy)\nprint(isinstance(Legacy(), Repo), Repo in Legacy.__mro__)   # → True False\n\nclass Bag:\n    def __iter__(self): return iter([])\nprint(issubclass(Bag, Iterable))                 # → True (__subclasshook__ 덕분)\n~~~\n\n## 5. ABC vs Protocol vs 덕 타이핑\n\n| 구분 | 덕 타이핑 | abc.ABC | typing.Protocol |\n|---|---|---|---|\n| 서브타이핑 | 없음(호출해 보면 앎) | 명목적(상속·register) | 구조적(모양이 맞으면 OK) |\n| 검사 시점 | 런타임 호출 시 | 인스턴스화 시 + isinstance | 정적 검사기, @runtime_checkable이면 isinstance |\n| 구현 재사용 | 없음 | 구체 메서드 상속 가능 | 명시 상속 시에만 |\n| 서드파티 클래스 수용 | 자연스러움 | register 필요 | 수정 없이 가능 |\n| 적합한 곳 | 스크립트·작은 코드 | 프레임워크 확장점, 강제 계약 | 라이브러리 API 타입 힌트 |\n\n~~~python\nfrom typing import Protocol, runtime_checkable\n\n@runtime_checkable\nclass Closer(Protocol):\n    def close(self) -> None: ...\n\nclass Sock:\n    def close(self): pass\nclass Bad:\n    close = 3                              # 호출 불가지만 이름은 있음\n\nprint(isinstance(Sock(), Closer))          # → True (상속 없음)\nprint(isinstance(Bad(), Closer))           # → True (멤버 존재만 봄: 런타임 검사의 한계)\nprint(isinstance(object(), Closer))        # → False\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.8: typing.Protocol·runtime_checkable(PEP 544).\n- 3.12: runtime_checkable 프로토콜의 isinstance 검사가 hasattr 대신 inspect.getattr_static을 써서 디스크립터·__getattr__을 실행하지 않는다(gh-102433). super() 호출을 빠르게 하는 LOAD_SUPER_ATTR 명령어 추가(CPython 구현 세부).\n- 3.14: super 객체가 copy·pickle 가능해짐.\n- 3.15: PEP 800 typing.disjoint_base 데코레이터(서로 배타적인 기반 클래스를 타입 검사기에 알림), Protocol 제네릭 매개변수 순서 처리 수정(gh-137191).\n\n> 기술사 포인트: super()를 \"부모 호출\"로 쓰면 감점 요소다. \"MRO상 다음 클래스로의 위임\"과 C3 merge 규칙을 다이아몬드 예시로 직접 계산해 보이고, 다형성 계약은 ABC(명목)·Protocol(구조) 중 무엇을 고를지 판단 기준까지 제시하라.",
 "sum": "파이썬은 C3 선형화로 계산한 __mro__ 순서대로 속성을 찾으며, super()는 부모가 아니라 MRO상 다음 클래스로 위임하므로 모든 클래스가 super()와 **kwargs 전달을 지켜야 협력적 다중 상속이 성립한다. abc.ABC는 인스턴스화 시점에 추상 메서드 미구현을 막는 명목적 계약이고, register·__subclasshook__으로 가상 서브클래스를 만들 수 있다. typing.Protocol은 상속 없이 모양만 맞추면 되는 구조적 서브타이핑이다.",
 "essay": {
  "q": "파이썬의 다중 상속에 대하여 가. C3 선형화 기반 MRO의 계산 원리와 보장 성질 나. super()의 동작과 협력적 다중 상속 설계 방법 다. 추상 기반 클래스(abc)와 Protocol의 차이 및 선택 기준을 설명하시오.",
  "intro": "다중 상속의 모호성(다이아몬드 문제)을 파이썬은 C3 선형화와 MRO 기반 super() 위임으로 해결한다.",
  "body": [
   "C3 식 L[C] = C + merge(...), head/tail 규칙, 지역 우선순위·단조성 보장, 모순 시 TypeError, 다이아몬드 계산 예",
   "super()는 type(self).__mro__에서 다음 클래스로 위임, __class__ 셀(PEP 3135), 협력 관례(모두 super 호출·**kwargs 전달·루트 클래스), 믹스인 배치",
   "abc.ABC·@abstractmethod는 인스턴스화 시 TypeError, register 가상 서브클래스, __subclasshook__ 구조적 판정",
   "ABC(명목적) vs Protocol(구조적, PEP 544) 비교표, runtime_checkable 한계, 상속 vs 조합 판단"
  ],
  "concl": "다중 상속은 상태 없는 믹스인과 협력적 super()로 한정하고, 계약은 Protocol로 느슨하게·ABC로 강하게 선택하며, 재사용은 조합을 우선하는 것이 유지보수에 유리하다.",
  "kw": [
   "C3 선형화",
   "__mro__",
   "merge",
   "super()",
   "협력적 다중 상속",
   "**kwargs",
   "abstractmethod",
   "register",
   "Protocol"
  ]
 },
 "rel": [
  "lc-class",
  "lc-metaclass",
  "eg-typing-adv"
 ]
},
{
 "id": "lc-descriptor",
 "s": "lc",
 "area": "클래스와 OOP",
 "title": "디스크립터와 속성 접근",
 "kw": [
  "__get__/__set__",
  "데이터 디스크립터",
  "비데이터 디스크립터",
  "__getattribute__",
  "__getattr__",
  "__set_name__",
  "cached_property",
  "__slots__"
 ],
 "cues": [
  [
   "디스크립터의 정의와 데이터/비데이터 디스크립터의 구분 기준은?",
   "클래스 속성으로 놓였을 때 __get__, __set__, __delete__ 중 하나 이상을 정의한 객체가 디스크립터다. __set__ 또는 __delete__가 있으면 데이터 디스크립터, __get__만 있으면 비데이터 디스크립터다. 구분이 중요한 이유는 인스턴스 __dict__와의 우선순위가 다르기 때문이다."
  ],
  [
   "object.__getattribute__ 가 obj.x 를 찾는 순서는?",
   "① type(obj).__mro__에서 x를 찾아 데이터 디스크립터면 그 __get__ 결과 반환 ② obj.__dict__에 x가 있으면 그 값 ③ 클래스에서 찾은 것이 비데이터 디스크립터면 __get__ 결과, 일반 값이면 그 값 ④ 모두 실패하면 AttributeError → 클래스에 __getattr__이 있으면 그것을 호출."
  ],
  [
   "__getattr__ 와 __getattribute__ 의 차이와 주의점은?",
   "__getattribute__는 모든 속성 접근에서 호출되는 기본 탐색 자체이고, __getattr__은 정상 탐색이 AttributeError로 실패했을 때만 호출되는 폴백이다. __getattribute__를 재정의할 때 내부에서 self.x를 쓰면 무한 재귀가 나므로 object.__getattribute__(self, name)을 호출해야 한다. 프록시·지연 로딩에는 보통 __getattr__이면 충분하다."
  ],
  [
   "property·함수·classmethod가 각각 어떤 디스크립터이며 그 결과는?",
   "함수는 비데이터 디스크립터라 인스턴스에 같은 이름을 대입하면 메서드가 가려진다. property는 __set__을 항상 가진 데이터 디스크립터라 인스턴스 __dict__보다 우선하고 세터가 없으면 대입이 AttributeError. classmethod는 __get__에서 클래스를 바인딩한 메서드를 돌려주는 비데이터 디스크립터다."
  ],
  [
   "__set_name__(PEP 487, 3.6)이 해결한 문제는?",
   "디스크립터가 자신이 어떤 속성 이름에 할당됐는지 알 방법이 없어 name을 중복으로 넘기거나 메타클래스를 써야 했다. 3.6부터 type.__new__가 클래스 생성 직후 네임스페이스의 각 객체에 __set_name__(owner, name)을 호출해 주므로, 검증 필드 디스크립터가 저장 키(예: _price)를 스스로 정할 수 있다."
  ],
  [
   "__slots__의 효과와 제약은?",
   "인스턴스 __dict__ 대신 고정 오프셋의 슬롯(멤버 디스크립터)을 만들어 인스턴스당 메모리를 줄이고 속성 접근을 약간 빠르게 한다. 제약: 선언하지 않은 속성 추가 불가, __weakref__를 넣지 않으면 약한 참조 불가, 슬롯 이름과 같은 클래스 속성 기본값 금지(ValueError), 하위 클래스가 __slots__를 안 쓰면 __dict__가 다시 생김, 비어 있지 않은 슬롯을 가진 두 기반 클래스의 다중 상속은 레이아웃 충돌. 3.15에서 모든 클래스에 __dict__·__weakref__ 슬롯 허용, tuple 하위 클래스에 임의 슬롯 허용."
  ]
 ],
 "notes": "## 1. 개념: 속성 접근을 가로채는 프로토콜\n- 디스크립터는 **클래스 속성**으로 놓인 객체 중 __get__(self, obj, objtype), __set__(self, obj, value), __delete__(self, obj) 중 하나 이상을 정의한 것이다.\n  - 데이터 디스크립터: __set__ 또는 __delete__ 보유 (property, __slots__ 멤버, 직접 만든 검증 필드)\n  - 비데이터 디스크립터: __get__만 보유 (함수, classmethod, staticmethod, functools.cached_property)\n- 파이썬 OOP의 메서드 바인딩·property·classmethod·__slots__가 모두 이 하나의 메커니즘 위에 있다. \"마법\"을 디스크립터로 환원해 설명하는 것이 핵심이다.\n\n## 2. 속성 조회 알고리즘 (object.__getattribute__)\n- 조회 순서 ① 클래스 MRO의 데이터 디스크립터 ② 인스턴스 __dict__ ③ 클래스 MRO의 비데이터 디스크립터·일반 클래스 속성 ④ AttributeError → __getattr__ 폴백.\n- 대입(object.__setattr__)은 MRO에 데이터 디스크립터가 있으면 그 __set__, 없으면 인스턴스 __dict__에 저장한다. 그래서 메서드(비데이터)는 인스턴스 대입으로 가려지지만 property(데이터)는 가려지지 않는다.\n- 클래스 자체의 속성 조회(Cls.x)는 type.__getattribute__가 처리하며 디스크립터의 __get__(None, Cls)를 부른다.\n\n| 우선순위 | 찾는 곳 | 예 | 인스턴스 __dict__로 가릴 수 있나 |\n|---|---|---|---|\n| 1 | 클래스의 데이터 디스크립터 | property, 슬롯 멤버, 검증 필드 | 불가 |\n| 2 | 인스턴스 __dict__ | self.x = 1 로 만든 값 | — |\n| 3 | 클래스의 비데이터 디스크립터 | 메서드, classmethod, cached_property | 가능 |\n| 4 | 일반 클래스 속성 | 상수, 기본값 | 가능 |\n| 5 | __getattr__ | 프록시, 지연 로딩 | — |\n\n~~~python\nclass Data:\n    def __get__(self, obj, owner): return 'data-desc'\n    def __set__(self, obj, v): raise AttributeError('읽기 전용')\n\nclass NonData:\n    def __get__(self, obj, owner): return 'nondata-desc'\n\nclass C:\n    d = Data()\n    n = NonData()\n    plain = 'class-attr'\n    def __getattr__(self, name): return f'fallback:{name}'\n\nc = C()\nc.__dict__.update(d='inst', n='inst', plain='inst')   # 디스크립터 우회하고 직접 넣기\nprint(c.d, c.n, c.plain)       # → data-desc inst inst\nprint(c.missing)               # → fallback:missing\nprint(type(C.__dict__['d']).__name__, C.n)   # → Data nondata-desc\n~~~\n\n## 3. __set_name__으로 만드는 재사용 검증 필드\n- 3.6(PEP 487)부터 type.__new__가 클래스 생성 직후 네임스페이스 객체마다 __set_name__(owner, name)을 호출한다. ORM 필드·검증기가 메타클래스 없이 자기 이름을 안다.\n- 값은 디스크립터 객체가 아니라 **인스턴스 쪽**에 저장해야 한다(디스크립터는 클래스당 하나라서 거기 저장하면 모든 인스턴스가 값을 공유하는 버그).\n\n~~~python\nclass Positive:\n    def __set_name__(self, owner, name):\n        self.public, self.private = name, '_' + name\n    def __get__(self, obj, owner):\n        if obj is None:\n            return self                      # 클래스로 접근하면 디스크립터 자신\n        return getattr(obj, self.private)\n    def __set__(self, obj, value):\n        if value <= 0:\n            raise ValueError(f'{self.public}는 양수여야 함: {value}')\n        setattr(obj, self.private, value)\n\nclass Order:\n    price = Positive()\n    qty = Positive()\n    def __init__(self, price, qty):\n        self.price, self.qty = price, qty\n\no = Order(10, 3)\nprint(o.price * o.qty, o.__dict__)     # → 30 {'_price': 10, '_qty': 3}\ntry:\n    o.qty = 0\nexcept ValueError as e:\n    print(e)                           # → qty는 양수여야 함: 0\nprint(Order.price.private)             # → _price\n~~~\n\n- functools.cached_property는 비데이터 디스크립터다. 첫 접근 때 계산해 인스턴스 __dict__에 같은 이름으로 써 넣고, 이후엔 ② 단계에서 바로 찾혀 __get__이 다시 불리지 않는다. 그래서 인스턴스에 __dict__가 필요하다. 3.12에서 속성 단위 내부 락이 제거되어(경합 문제) 여러 스레드가 같은 인스턴스에서 게터를 중복 실행할 수 있다. 필요하면 게터 안에서 직접 동기화한다.\n\n## 4. __slots__: 메모리와 맞바꾼 유연성\n- __slots__ = ('x', 'y')를 선언하면 인스턴스 __dict__를 만들지 않고, 클래스에 x·y 멤버 디스크립터(데이터 디스크립터)를 두어 객체 내부 고정 위치에 값을 저장한다.\n- 이점: 인스턴스 수가 많을 때 메모리 감소, 오타 속성 대입을 AttributeError로 잡음. dataclass(slots=True)(3.10)로 쉽게 쓸 수 있다.\n- 제약: 동적 속성 불가, __weakref__ 미선언 시 약한 참조 불가, cached_property 사용 불가(__dict__ 없음), 하위 클래스가 __slots__를 생략하면 __dict__ 부활, 비어 있지 않은 슬롯을 가진 두 기반의 다중 상속은 레이아웃 충돌(TypeError).\n\n~~~python\nimport tracemalloc\n\nclass P:\n    def __init__(self, x, y): self.x, self.y = x, y\nclass S:\n    __slots__ = ('x', 'y')\n    def __init__(self, x, y): self.x, self.y = x, y\n\ndef measure(cls, n=20_000):\n    tracemalloc.start()\n    objs = [cls(i, i) for i in range(n)]\n    size, _ = tracemalloc.get_traced_memory()\n    tracemalloc.stop()\n    return size / n\n\np, s = measure(P), measure(S)\nprint(f'예: dict {p:.0f}B / slots {s:.0f}B per obj')   # 값은 버전·빌드마다 다름\nassert s < p                                          # 슬롯이 더 작다는 주장만 확인\ntry:\n    S(1, 2).z = 3\nexcept AttributeError as e:\n    print(type(e).__name__)                           # → AttributeError\nprint(hasattr(S(1, 2), '__dict__'))                   # → False\n~~~\n\n- CPython 구현 세부(언어 사양 아님): 3.11 이후 일반 클래스도 인스턴스 dict를 지연 생성하고 키 공유(PEP 412) 등으로 dict 방식의 오버헤드가 줄어, 슬롯과의 차이가 예전보다 작다. 판단은 실측으로 한다.\n\n~~~python\n# Python 3.15\nclass Pair(tuple):                  # 3.15부터 tuple 하위 클래스에 임의 슬롯 허용\n    __slots__ = ('label',)\np = Pair((1, 2)); p.label = 'xy'\nprint(p, p.label)                   # → (1, 2) xy\n\nclass MyInt(int):                   # 3.15부터 모든 클래스에 __dict__/__weakref__ 슬롯 허용\n    __slots__ = ('__weakref__',)\nimport weakref\nn = MyInt(5); r = weakref.ref(n)\nprint(r() == 5)                     # → True\n~~~\n\n## 5. 버전별 변화·최신 동향\n- 3.6: __set_name__, __init_subclass__(PEP 487).\n- 3.10: dataclass(slots=True).\n- 3.12: cached_property 내부 락 제거.\n- 3.15: 모든 클래스에서 __dict__·__weakref__ 슬롯 정의 허용, tuple 하위 클래스(namedtuple 포함)에 임의 __slots__ 허용(gh-41779). __dict__·__weakref__ 디스크립터를 인터프리터당 하나로 공유해 클래스 생성이 빨라짐(gh-135228).\n\n> 기술사 포인트: \"데이터 디스크립터 > 인스턴스 __dict__ > 비데이터 디스크립터 > __getattr__\" 우선순위 표 하나로 메서드 가리기, property 우선, cached_property 캐싱 원리를 모두 설명할 수 있다. __slots__는 \"메모리 vs 유연성\" 트레이드오프와 실측 근거를 함께 제시하라.",
 "sum": "디스크립터는 클래스 속성으로서 __get__/__set__/__delete__로 속성 접근을 가로채는 프로토콜이며, 메서드 바인딩·property·classmethod·__slots__가 모두 이 위에 있다. object.__getattribute__는 데이터 디스크립터 → 인스턴스 __dict__ → 비데이터 디스크립터·클래스 속성 → __getattr__ 순으로 찾는다. __set_name__(3.6)으로 재사용 검증 필드를 만들 수 있고, __slots__는 인스턴스 __dict__를 없애 메모리를 줄이는 대신 동적 속성 등 유연성을 잃는다(3.15에서 제약 일부 완화).",
 "essay": {
  "q": "파이썬 디스크립터에 대하여 가. 디스크립터 프로토콜과 데이터/비데이터 디스크립터의 구분 나. 속성 조회 우선순위와 property·메서드·cached_property의 동작 원리 다. __slots__의 내부 동작, 장단점 및 적용 판단 기준을 설명하시오.",
  "intro": "디스크립터는 파이썬 객체 모델에서 속성 접근을 사용자 정의할 수 있게 하는 핵심 프로토콜로, 메서드와 property가 모두 이 위에 구현된다.",
  "body": [
   "__get__/__set__/__delete__ 정의, __set__·__delete__ 유무로 데이터/비데이터 구분, 클래스 속성일 때만 작동",
   "object.__getattribute__ 순서(데이터 디스크립터 → 인스턴스 __dict__ → 비데이터 → __getattr__), 대입 규칙, 메서드 가리기와 property 우선, cached_property가 __dict__에 써 넣는 원리",
   "__set_name__(PEP 487)으로 이름을 아는 검증 필드, 값은 인스턴스에 저장해야 하는 이유",
   "__slots__ 멤버 디스크립터, 메모리 절감과 제약(동적 속성·weakref·다중 상속·cached_property), 3.15 완화(gh-41779), 실측 기반 적용"
  ],
  "concl": "디스크립터는 프레임워크 수준의 재사용(ORM 필드·검증)에 쓰고, 일반 코드는 property로 충분하며, __slots__는 대량 인스턴스에서 실측으로 효과가 확인될 때 적용하는 것이 바람직하다.",
  "kw": [
   "__get__",
   "데이터 디스크립터",
   "비데이터 디스크립터",
   "__getattribute__",
   "__getattr__",
   "__set_name__",
   "cached_property",
   "__slots__",
   "멤버 디스크립터"
  ]
 },
 "rel": [
  "lc-class",
  "lc-dataclass",
  "lc-metaclass"
 ]
},
{
 "id": "lc-metaclass",
 "s": "lc",
 "area": "클래스와 OOP",
 "title": "메타클래스와 클래스 생성",
 "kw": [
  "type",
  "__prepare__",
  "class 문 실행 과정",
  "메타클래스 충돌",
  "__init_subclass__",
  "클래스 데코레이터",
  "ABCMeta·EnumType",
  "__mro_entries__"
 ],
 "cues": [
  [
   "class 문이 클래스 객체를 만드는 단계를 순서대로 말하면?",
   "① 기반 클래스의 __mro_entries__ 해석(PEP 560) ② 적절한 메타클래스 결정(명시값과 기반들의 메타클래스 중 가장 파생된 것) ③ metaclass.__prepare__(name, bases, **kw)로 네임스페이스 준비 ④ 그 네임스페이스에서 본문 실행 ⑤ metaclass(name, bases, ns, **kw) 호출 — type.__new__ 안에서 __set_name__과 부모의 __init_subclass__ 호출 ⑥ 클래스 데코레이터 적용 후 이름 바인딩."
  ],
  [
   "메타클래스란 무엇이고 type과의 관계는?",
   "메타클래스는 클래스를 만드는 클래스, 즉 클래스의 타입이다. 기본 메타클래스는 type이며 type(type) is type이다. 메타클래스의 __new__/__init__은 클래스 생성을, __call__은 그 클래스의 인스턴스 생성(Cls())을 제어한다."
  ],
  [
   "__prepare__는 무엇을 할 수 있게 하는가?",
   "클래스 본문이 실행될 네임스페이스 객체를 메타클래스가 직접 제공하게 한다(PEP 3115, 3.0). 중복 정의 감지, 정의 순서 기록 등에 쓴다. 3.6부터 클래스 네임스페이스가 정의 순서를 보존(PEP 520)하므로 순서 기록 목적의 OrderedDict 반환은 더 이상 필요 없다."
  ],
  [
   "메타클래스 충돌(metaclass conflict)은 왜 생기나?",
   "파생 클래스의 메타클래스는 모든 기반 클래스의 메타클래스의 하위 클래스여야 한다. 메타클래스 M1을 쓰는 A와 M2를 쓰는 B를 함께 상속하면, 둘 다의 하위인 메타클래스가 없어 TypeError가 난다. 해결은 class M3(M1, M2)를 만들어 지정하는 것이지만, 이 비용 때문에 라이브러리는 메타클래스를 피하는 편이 낫다."
  ],
  [
   "__init_subclass__(PEP 487)가 메타클래스의 어떤 용도를 대체하는가?",
   "하위 클래스가 정의될 때 부모 클래스의 __init_subclass__(cls, **kw)가 자동 호출(암묵적 classmethod)되므로, 하위 클래스 등록(플러그인 레지스트리), 필수 속성 검증, 클래스 키워드 인자 처리를 메타클래스 없이 할 수 있다. 일반 상속으로 전파되고 메타클래스 충돌이 없다."
  ],
  [
   "메타클래스·__init_subclass__·클래스 데코레이터 중 무엇을 고를지 기준은?",
   "① 클래스 하나만 가공 → 클래스 데코레이터(dataclass처럼 명시적, 상속 안 됨) ② 계층 전체의 하위 클래스 등록·검증 → __init_subclass__ ③ 네임스페이스 자체 교체(__prepare__), 클래스 객체의 동작 변경(클래스에 대한 연산자, __call__ 제어), 본문 실행 전 개입이 필요할 때만 메타클래스(Enum·ABC·ORM 수준)."
  ]
 ],
 "notes": "## 1. 개념: 클래스의 클래스\n- 모든 값에는 타입이 있고 클래스도 값이므로 타입이 있다. 그 타입이 **메타클래스**다. 기본값은 type이며 type(int) is type, type(type) is type이다.\n- type은 두 얼굴을 가진다: type(obj)는 타입 조회, type(name, bases, ns)는 새 클래스 생성.\n- 메타클래스 메서드의 역할\n  - __prepare__: 본문 실행용 네임스페이스 제공\n  - __new__/__init__: 클래스 객체 생성·초기화\n  - __call__: 그 클래스의 인스턴스 생성 Cls(...) 제어(기본 type.__call__이 __new__ → __init__ 호출)\n\n## 2. class 문의 실행 과정 (데이터 모델 문서 \"Customizing class creation\")\n- ① __mro_entries__ 해석: 기반 목록에 클래스가 아닌 것(예: List[int])이 있으면 그 객체의 __mro_entries__로 실제 기반을 얻는다(PEP 560, 3.7).\n- ② 메타클래스 결정: metaclass= 키워드와 각 기반의 type() 중 **가장 파생된 것**. 공통 하위가 없으면 TypeError.\n- ③ 네임스페이스 준비: ns = meta.__prepare__(name, bases, **kw)\n- ④ 본문 실행: exec(본문, globals, ns)와 같은 효과. __module__, __qualname__ 등이 들어간다.\n- ⑤ 클래스 생성: meta(name, bases, ns, **kw). type.__new__ 내부에서 각 속성의 __set_name__ 호출 → 부모의 __init_subclass__ 호출.\n- ⑥ 클래스 데코레이터를 아래에서 위로 적용하고 이름에 바인딩.\n\n~~~python\nlog = []\nclass Meta(type):\n    @classmethod\n    def __prepare__(mcls, name, bases, **kw):\n        log.append(f'prepare {name} {kw}')\n        return {}\n    def __new__(mcls, name, bases, ns, **kw):\n        log.append(f'meta.__new__ {name}')\n        return super().__new__(mcls, name, bases, ns, **kw)  # kw를 넘겨야 __init_subclass__가 받음\n    def __init__(cls, name, bases, ns, **kw):\n        log.append(f'meta.__init__ {name}')\n        super().__init__(name, bases, ns, **kw)\n\nclass Field:\n    def __set_name__(self, owner, name):\n        log.append(f'set_name {owner.__name__}.{name}')\n\nclass Base(metaclass=Meta):\n    def __init_subclass__(cls, **kw):\n        log.append(f'init_subclass {cls.__name__} {kw}')\n\ndef deco(cls):\n    log.append(f'decorator {cls.__name__}')\n    return cls\n\nlog.clear()\n@deco\nclass Model(Base, table='users'):\n    log.append('body')\n    f = Field()\nprint(*log, sep='\\n')\n# → prepare Model {'table': 'users'}\n# → body\n# → meta.__new__ Model\n# → set_name Model.f\n# → init_subclass Model {'table': 'users'}\n# → meta.__init__ Model\n# → decorator Model\n~~~\n\n## 3. 메타클래스의 실제 사례\n- ABCMeta: 추상 메서드 수집, register·__subclasshook__로 isinstance/issubclass 판정 커스터마이즈.\n- enum.EnumType(3.11에서 EnumMeta 개명, 별칭 유지): 본문 이름을 멤버 객체로 바꾸고, Color(1)·Color['RED'] 조회, len·iter 같은 **클래스 자체에 대한 연산**을 제공. 이런 \"클래스에 대한 연산\"은 메타클래스만 가능하다.\n- ORM(예: Django Model): 필드 선언을 모아 테이블 메타데이터를 만든다. 최근 라이브러리는 __set_name__·__init_subclass__로 같은 일을 더 가볍게 한다.\n\n## 4. 더 가벼운 대안과 비교\n\n| 기준 | 클래스 데코레이터 | __init_subclass__ | 메타클래스 |\n|---|---|---|---|\n| 개입 시점 | 클래스 완성 후 | 하위 클래스 생성 직후 | 네임스페이스 준비부터 |\n| 상속 전파 | 안 됨(클래스마다 붙임) | 자동 | 자동 |\n| 다른 라이브러리와 합성 | 쉬움(겹쳐 쓰기) | 쉬움(super 협력) | 메타클래스 충돌 위험 |\n| 할 수 있는 일 | 메서드 생성·래핑(dataclass) | 등록·검증·키워드 인자 | __prepare__, 클래스 연산자, __call__ 제어 |\n| 가독성 | 높음(명시적) | 높음 | 낮음(암묵적) |\n\n~~~python\nclass Plugin:\n    registry = {}\n    def __init_subclass__(cls, *, name=None, **kw):\n        super().__init_subclass__(**kw)          # 협력적 호출\n        if not hasattr(cls, 'run'):\n            raise TypeError(f'{cls.__name__}: run() 필요')\n        Plugin.registry[name or cls.__name__.lower()] = cls\n\nclass Csv(Plugin, name='csv'):\n    def run(self): return 'csv!'\nclass Json(Plugin):\n    def run(self): return 'json!'\n\nprint(sorted(Plugin.registry))                  # → ['csv', 'json']\nprint(Plugin.registry['csv']().run())           # → csv!\ntry:\n    class Broken(Plugin): pass\nexcept TypeError as e:\n    print(e)                                    # → Broken: run() 필요\n~~~\n\n## 5. 메타클래스 충돌과 __call__\n- 메타클래스는 상속되므로 두 계층을 섞으면 충돌한다. 아래는 충돌과, 메타클래스 __call__로 인스턴스 생성을 가로채는 싱글턴 예다(싱글턴은 모듈 수준 객체가 더 파이썬답다는 점도 함께 기억).\n\n~~~python\nclass M1(type): pass\nclass M2(type): pass\nclass A(metaclass=M1): pass\nclass B(metaclass=M2): pass\ntry:\n    class C(A, B): pass\nexcept TypeError as e:\n    print(str(e)[:20])               # → metaclass conflict:\n\nclass Single(type):\n    _inst = {}\n    def __call__(cls, *a, **kw):     # Cls(...) 호출 자체를 가로챔\n        if cls not in cls._inst:\n            cls._inst[cls] = super().__call__(*a, **kw)\n        return cls._inst[cls]\n\nclass Config(metaclass=Single):\n    def __init__(self): print('init 1회')\nprint(Config() is Config())          # → init 1회 / True\n~~~\n\n## 6. 버전별 변화·주의점\n- 3.0: __prepare__(PEP 3115). 3.6: __init_subclass__·__set_name__(PEP 487), 정의 순서 보존(PEP 520). 3.7: __mro_entries__·__class_getitem__(PEP 560).\n- 3.14: 어노테이션 지연 평가(PEP 649·749)로 클래스 네임스페이스에 __annotations__ 대신 어노테이트 함수가 들어간다. 메타클래스 __new__에서 ns['__annotations__']를 읽던 코드는 깨지므로 annotationlib.get_annotate_from_class_namespace(ns)를 써야 한다. 네임스페이스 키 이름(__annotate_func__ 등)은 구현 세부.\n\n~~~python\n# Python 3.14\nimport annotationlib\nclass Meta(type):\n    def __new__(mcls, name, bases, ns):\n        print('__annotations__' in ns)                     # → False\n        ann = annotationlib.get_annotate_from_class_namespace(ns)\n        print(ann(annotationlib.Format.VALUE))             # → {'x': <class 'int'>}\n        return super().__new__(mcls, name, bases, ns)\nclass A(metaclass=Meta):\n    x: int\n~~~\n\n> 기술사 포인트: \"메타클래스가 필요하다고 확신하지 못하면 필요 없다\"(Tim Peters)는 원칙을 인용하되, class 문 6단계 실행 과정을 정확히 쓰고 데코레이터 → __init_subclass__ → 메타클래스의 단계적 선택 기준을 표로 제시하면 깊이를 보여 줄 수 있다.",
 "sum": "메타클래스는 클래스의 타입(기본 type)으로, class 문은 __mro_entries__ 해석 → 메타클래스 결정 → __prepare__ → 본문 실행 → metaclass(name, bases, ns) 호출(__set_name__·__init_subclass__ 포함) → 데코레이터 적용 순으로 실행된다. ABCMeta·EnumType처럼 클래스 자체의 동작을 바꿀 때 쓰지만, 등록·검증은 __init_subclass__(PEP 487), 단일 클래스 가공은 클래스 데코레이터가 더 가볍고 충돌이 없다. 3.14부터는 네임스페이스에서 __annotations__ 대신 annotationlib로 어노테이션을 얻어야 한다.",
 "essay": {
  "q": "파이썬 메타클래스에 대하여 가. 메타클래스의 개념과 class 문의 실행 과정 나. 메타클래스의 활용 사례와 문제점(충돌·가독성) 다. __init_subclass__·클래스 데코레이터와 비교한 선택 기준을 설명하시오.",
  "intro": "메타클래스는 클래스 생성 과정에 개입하는 가장 강력한 수단이지만, 대부분의 요구는 더 가벼운 훅으로 해결할 수 있다.",
  "body": [
   "type은 클래스의 클래스, type(name, bases, ns), 메타클래스의 __prepare__·__new__·__init__·__call__ 역할",
   "class 문 6단계: __mro_entries__ → 메타클래스 결정 → __prepare__ → 본문 실행 → 메타클래스 호출(__set_name__, __init_subclass__) → 데코레이터",
   "사례: ABCMeta, EnumType(클래스 연산), ORM 필드 수집, 싱글턴(__call__), 문제점: 메타클래스 충돌, 암묵성, 3.14 어노테이션 변화",
   "비교표: 데코레이터(단일 클래스) / __init_subclass__(계층 등록·검증) / 메타클래스(네임스페이스·클래스 연산)"
  ],
  "concl": "데코레이터 → __init_subclass__ → 메타클래스 순으로 최소 권한 원칙에 따라 선택하고, 메타클래스는 프레임워크 핵심부에 한정하는 것이 바람직하다.",
  "kw": [
   "type",
   "메타클래스",
   "__prepare__",
   "__init_subclass__",
   "__set_name__",
   "메타클래스 충돌",
   "클래스 데코레이터",
   "EnumType",
   "PEP 487"
  ]
 },
 "rel": [
  "lc-class",
  "lc-descriptor",
  "lc-dataclass"
 ]
},
{
 "id": "lc-dataclass",
 "s": "lc",
 "area": "클래스와 OOP",
 "title": "데이터 클래스와 열거형",
 "kw": [
  "dataclass",
  "field·default_factory",
  "frozen·__hash__",
  "slots·kw_only",
  "__post_init__",
  "NamedTuple·TypedDict",
  "Enum·StrEnum·Flag",
  "sentinel"
 ],
 "cues": [
  [
   "@dataclass는 무엇을 어떻게 만들어 주는가?",
   "클래스 어노테이션(__annotations__)에서 필드를 순서대로 모아 __init__, __repr__, __eq__(옵션에 따라 순서 비교, __hash__, __setattr__ 등)를 만든다. dataclasses 모듈이 메서드 소스 코드 문자열을 만들어 exec로 컴파일하므로 손으로 쓴 메서드와 같은 속도다. 메타클래스도 상속도 아닌 클래스 데코레이터라 기존 클래스를 그대로 돌려준다(slots=True만 새 클래스)."
  ],
  [
   "가변 기본값 금지와 default_factory가 필요한 이유는?",
   "기본값은 클래스 생성 시 한 번 만들어져 모든 인스턴스가 공유하므로 list 같은 가변 기본값은 공유 버그를 만든다. dataclass는 이를 ValueError로 막는다(3.11부터 list·dict·set 목록 검사 대신 해시 불가능한 값 전체를 거부). 인스턴스마다 새 객체는 field(default_factory=list)로 만든다."
  ],
  [
   "eq·frozen·unsafe_hash 조합에 따라 __hash__는 어떻게 되나?",
   "eq=True(기본), frozen=False면 __hash__=None으로 설정되어 해시 불가(가변 객체를 dict 키로 쓰는 실수 방지). eq=True, frozen=True면 필드 기반 __hash__ 생성. unsafe_hash=True면 가변인데도 강제로 생성(위험). frozen 인스턴스에 대입하면 FrozenInstanceError."
  ],
  [
   "3.10에 추가된 slots·kw_only·match_args 옵션의 의미는?",
   "slots=True는 __slots__를 가진 새 클래스를 만들어 메모리를 줄이고 오타 속성을 막는다. kw_only=True(또는 KW_ONLY 표지)는 필드를 키워드 전용 인자로 만들어 기본값 있는 부모 필드 뒤에 기본값 없는 필드를 둘 수 있게 한다. match_args(기본 True)는 __match_args__를 생성해 위치 기반 클래스 패턴 매칭을 지원한다."
  ],
  [
   "dataclass·NamedTuple·TypedDict·attrs·Pydantic의 선택 기준은?",
   "dataclass는 표준 라이브러리 일반 레코드 클래스, NamedTuple은 불변·튜플 호환(언패킹, 인덱스)이 필요할 때, TypedDict는 JSON 같은 dict 모양에 정적 타입만 붙일 때(런타임은 그냥 dict). attrs는 dataclass의 원형으로 검증기·변환기가 풍부하고, Pydantic은 외부 입력의 런타임 검증·형 변환·직렬화(API 경계)에 쓴다."
  ],
  [
   "Enum·IntEnum·StrEnum·Flag의 차이는?",
   "Enum 멤버는 싱글턴이고 값이 같아도 정수와 같지 않다(Color.RED == 1은 False). IntEnum은 int 하위 클래스라 정수와 비교·연산되며 3.11부터 str()이 정수 문자열. StrEnum(3.11)은 str 하위 클래스이고 auto()가 소문자 이름을 값으로 쓴다. Flag는 비트 OR(|)로 조합 가능한 플래그 집합이다."
  ],
  [
   "3.15의 내장 sentinel(PEP 661)은 기존 방식과 무엇이 다른가?",
   "object()로 만든 표지값은 repr이 주소라 읽기 어렵고 pickle·copy 후 동일성이 깨진다. sentinel(\"MISSING\")은 repr이 이름 그대로이고, copy·deepcopy 후에도 같은 객체이며, 모듈과 이름으로 임포트 가능하면 pickle 후에도 동일성이 유지되고, int | MISSING 처럼 타입 표현식에 쓸 수 있다. 하위 클래스는 만들 수 없다."
  ]
 ],
 "notes": "## 1. 개념: 반복 코드 생성기 dataclass (PEP 557, 3.7)\n- @dataclass는 클래스 본문의 **어노테이션**을 필드 목록으로 삼아 __init__·__repr__·__eq__ 등을 만들어 붙이는 **클래스 데코레이터**다. ClassVar로 표시한 이름은 필드에서 빠지고, InitVar는 __init__ 인자로만 쓰이고 저장되지 않는다.\n- 생성 원리: dataclasses 모듈이 def __init__(self, x, ...): self.x = x 같은 **소스 문자열을 만들어 exec**로 컴파일한다. 런타임 속도는 손으로 쓴 클래스와 같고 비용은 정의 시점에 한 번 든다.\n- __post_init__: 생성된 __init__ 끝에서 호출되어 파생 필드 계산·검증을 넣는 자리다.\n\n~~~python\nfrom dataclasses import dataclass, field, FrozenInstanceError, fields\n\n@dataclass\nclass Job:\n    name: str\n    tags: list[str] = field(default_factory=list)   # 인스턴스마다 새 리스트\n    retries: int = 3\n    key: str = field(init=False, repr=False)\n    def __post_init__(self):\n        if self.retries < 0:\n            raise ValueError('retries >= 0')\n        self.key = self.name.lower()\n\na, b = Job('Build'), Job('Build')\na.tags.append('ci')\nprint(a)                        # → Job(name='Build', tags=['ci'], retries=3)\nprint(b.tags, a == Job('Build', ['ci']))   # → [] True\nprint([f.name for f in fields(Job)])      # → ['name', 'tags', 'retries', 'key']\nprint(Job.__hash__)             # → None   (eq=True, frozen=False → 해시 불가)\n\ntry:\n    @dataclass\n    class Bad:\n        items: list = []        # 가변 기본값\nexcept ValueError as e:\n    print('ValueError:', 'default_factory' in str(e))   # → ValueError: True\n\n@dataclass(frozen=True)\nclass Point:\n    x: int\n    y: int\np = Point(1, 2)\nprint(hash(p) == hash(Point(1, 2)))       # → True\ntry:\n    p.x = 9\nexcept FrozenInstanceError as e:\n    print(type(e).__name__)               # → FrozenInstanceError\n~~~\n\n## 2. 주요 옵션과 버전\n\n| 옵션 | 도입 | 효과 | 주의 |\n|---|---|---|---|\n| order=True | 3.7 | __lt__ 등 생성(필드 튜플 비교) | 필드 순서가 곧 정렬 기준 |\n| frozen=True | 3.7 | 대입 시 FrozenInstanceError, __hash__ 생성 | __post_init__에서는 object.__setattr__ 필요 |\n| slots=True | 3.10 | __slots__ 가진 **새 클래스** 반환 | 3.12까지 인자 없는 super() 실패(이 컨테이너에서 3.13부터 동작 확인) |\n| kw_only=True / KW_ONLY | 3.10 | 키워드 전용 필드 | 상속 시 필드 순서 문제 해결 |\n| match_args | 3.10 | __match_args__ 생성 | 기본 True |\n| weakref_slot=True | 3.11 | slots에 __weakref__ 추가 | slots=True와 함께 |\n| field(doc=...) | 3.14 | 필드 문서 문자열 | 이 컨테이너 3.14에서 시그니처 확인 |\n\n- 3.13: copy.replace()로 dataclass·namedtuple 등 __replace__를 가진 객체의 \"일부 필드만 바꾼 복사본\"을 같은 방식으로 만든다.\n\n~~~python\nimport copy\nfrom dataclasses import dataclass, KW_ONLY\n\n@dataclass(order=True, slots=True)\nclass Version:\n    major: int\n    minor: int = 0\n    _: KW_ONLY\n    label: str = ''\n\nvs = [Version(1, 10), Version(1, 2), Version(0, 9, label='rc')]\nprint([f'{v.major}.{v.minor}' for v in sorted(vs)])   # → ['0.9', '1.2', '1.10']\nv2 = copy.replace(vs[0], minor=11)                    # 3.13+\nprint(v2, hasattr(v2, '__dict__'))   # → Version(major=1, minor=11, label='') False\ntry:\n    Version(1, 2, 'x')                                # label은 키워드 전용\nexcept TypeError as e:\n    print(type(e).__name__)                           # → TypeError\n~~~\n\n## 3. 비슷한 도구 비교\n\n| 도구 | 성격 | 가변성 | 런타임 검증 | 적합한 곳 |\n|---|---|---|---|---|\n| dataclass | 표준 레코드 클래스 | 선택 | 없음(직접 __post_init__) | 도메인 객체 일반 |\n| typing.NamedTuple | 튜플 하위 클래스 | 불변 | 없음 | 언패킹·인덱스 호환, 가벼운 값 |\n| typing.TypedDict | dict의 정적 타입 | 가변 | 없음(런타임은 dict) | JSON 모양에 타입 힌트 |\n| attrs | 서드파티, dataclass의 원형 | 선택 | validators·converters | 세밀한 제어 |\n| Pydantic | 서드파티 검증 모델 | 선택 | 강제·형 변환·직렬화 | API·설정 등 외부 입력 경계 |\n\n## 4. 열거형(enum)\n- Enum 클래스는 메타클래스 EnumType(3.11 개명, 옛 이름 EnumMeta 유지)이 본문의 이름=값을 **싱글턴 멤버**로 바꾼다. 멤버 비교는 is로 해도 안전하다.\n- 조회: Color(1)은 값으로, Color['RED']는 이름으로. 3.12부터 1 in Color처럼 값으로 멤버십 검사 가능(그 전엔 TypeError).\n- auto(): 값을 자동 부여(Enum은 1부터 증가, StrEnum은 소문자 이름, Flag는 2의 거듭제곱).\n- IntEnum·StrEnum은 각각 int·str의 하위 클래스라 기존 API와 섞어 쓸 수 있지만, 그만큼 타입 안전성이 약하다. 3.11에서 IntEnum의 str()·format()이 int와 같아졌다.\n\n~~~python\nfrom enum import Enum, IntEnum, StrEnum, Flag, auto\n\nclass Color(Enum):\n    RED = 1\n    GREEN = 2\nclass Level(IntEnum):\n    LOW = 1\n    HIGH = 2\nclass Env(StrEnum):\n    DEV = auto()\n    PROD = auto()\nclass Perm(Flag):\n    R = auto()\n    W = auto()\n    X = auto()\n\nprint(Color(1) is Color.RED, Color['GREEN'].value, Color.RED == 1)   # → True 2 False\nprint(Level.HIGH > 1, str(Level.LOW), sorted([Level.HIGH, 0]))      # → True 1 [0, <Level.HIGH: 2>]\nprint(repr(Env.PROD), Env.PROD == 'prod', f'{Env.DEV}')             # → <Env.PROD: 'prod'> True dev\nrw = Perm.R | Perm.W\nprint(Perm.W in rw, Perm.X in rw, rw.value)                         # → True False 3\nprint(2 in Color, [m.name for m in Color])                          # → True ['RED', 'GREEN']\n~~~\n\n## 5. 표지값(sentinel): None으로 부족할 때\n- \"인자를 안 줬음\"을 None과 구분하려고 흔히 _MISSING = object()를 썼다. 단점: repr이 주소, pickle 후 동일성 깨짐, 타입 힌트로 표현 곤란.\n- 3.15: 내장 sentinel 타입(PEP 661). 시그니처 sentinel(name, /, *, repr=None).\n\n~~~python\n# Python 3.15\nimport copy, pickle\nMISSING = sentinel('MISSING')\ndef get(d, key, default=MISSING):\n    if key in d:\n        return d[key]\n    if default is MISSING:\n        raise KeyError(key)\n    return default\nprint(repr(MISSING), get({}, 'a', None))                   # → MISSING None\nprint(copy.deepcopy(MISSING) is MISSING)                   # → True\nprint(pickle.loads(pickle.dumps(MISSING)) is MISSING)      # → True\nprint(int | MISSING)                                       # → int | MISSING\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.11: 해시 불가 기본값 일괄 거부, StrEnum·enum.verify·member/nonmember. 3.12: Enum 값 멤버십 검사. 3.14: 어노테이션 지연 평가로 전방 참조 필드 타입을 문자열 없이 씀. 3.15: sentinel(PEP 661), frozendict(PEP 814), 생성된 __init__ 어노테이션에서 내부 타입 이름 제거(gh-137530).\n\n> 기술사 포인트: dataclass를 \"코드 생성(exec) 데코레이터\"로, Enum을 \"메타클래스가 만든 싱글턴 집합\"으로 설명하고, 외부 입력 경계에는 Pydantic, 내부 도메인에는 dataclass라는 계층별 선택 기준을 제시하면 설계 판단 역량을 보여 줄 수 있다.",
 "sum": "@dataclass(PEP 557, 3.7)는 어노테이션을 필드로 모아 __init__·__repr__·__eq__ 등을 소스 생성·exec로 만들어 주는 클래스 데코레이터이며, default_factory·frozen(해시)·slots·kw_only(3.10) 옵션으로 설계 의도를 표현한다. NamedTuple은 불변 튜플, TypedDict는 dict 정적 타입, Pydantic은 런타임 검증용으로 용도가 다르다. enum은 메타클래스 EnumType이 만든 싱글턴 멤버 집합이며 IntEnum·StrEnum(3.11)·Flag로 확장되고, 3.15에는 표지값용 내장 sentinel(PEP 661)이 추가됐다.",
 "essay": {
  "q": "파이썬의 데이터 표현 도구에 대하여 가. dataclass의 코드 생성 원리와 주요 옵션(frozen·slots·kw_only 등) 나. NamedTuple·TypedDict·Pydantic 등과의 비교 및 선택 기준 다. enum의 동작 원리와 활용, 표지값(sentinel) 설계를 설명하시오.",
  "intro": "파이썬은 반복적인 데이터 클래스 코드를 dataclass로, 이름 있는 상수 집합을 enum으로 표준화했으며, 3.15에서는 표지값까지 내장 타입으로 제공한다.",
  "body": [
   "dataclass: 어노테이션 → 필드, 소스 생성 후 exec, __post_init__, default_factory와 가변 기본값 금지, eq/frozen에 따른 __hash__ 규칙",
   "옵션: order, frozen(FrozenInstanceError), slots(3.10, 새 클래스), kw_only/KW_ONLY, match_args, weakref_slot(3.11), copy.replace(3.13)",
   "비교표: dataclass / NamedTuple / TypedDict / attrs / Pydantic, 내부 도메인 vs 외부 입력 경계",
   "enum: EnumType 메타클래스, 싱글턴 멤버, 값·이름 조회, IntEnum·StrEnum(3.11)·Flag·auto, sentinel(PEP 661, 3.15)의 repr·copy·pickle 동일성"
  ],
  "concl": "경계에서는 검증(Pydantic), 내부에서는 가벼운 dataclass(frozen 우선), 상태값은 Enum, \"값 없음\"은 sentinel로 표현해 의도를 타입으로 드러내는 것이 바람직하다.",
  "kw": [
   "dataclass",
   "PEP 557",
   "default_factory",
   "frozen",
   "__hash__",
   "slots",
   "NamedTuple",
   "StrEnum",
   "sentinel"
  ]
 },
 "rel": [
  "lc-descriptor",
  "lc-match",
  "eg-typing"
 ]
}
);
