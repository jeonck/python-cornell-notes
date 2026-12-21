/* 파이썬 코딩 코넬 노트 데이터 (eg1) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "eg-typing",
 "s": "eg",
 "area": "타입 시스템",
 "title": "타입 힌트와 정적 분석",
 "kw": [
  "PEP 484",
  "점진적 타이핑",
  "Any vs object",
  "Optional",
  "mypy·pyright·ty",
  "PEP 649·749",
  "annotationlib",
  "경계부터 도입"
 ],
 "cues": [
  [
   "파이썬 타입 힌트를 \"점진적 타이핑\"이라고 부르는 이유와, 인터프리터가 힌트를 강제하지 않는다는 말의 정확한 의미는?",
   "PEP 484(3.5)는 힌트가 없는 코드를 암묵적 Any로 취급해 검사기가 통과시키므로, 힌트를 붙인 만큼만 검사가 확장된다(점진적). 인터프리터는 어노테이션을 __annotations__ 메타데이터로 저장할 뿐 호출 시 타입을 확인하지 않는다. 검사는 mypy·pyright 같은 외부 정적 도구가, 런타임 검증은 pydantic 같은 라이브러리가 어노테이션을 읽어 별도로 수행한다."
  ],
  [
   "Any와 object는 둘 다 \"아무 값이나 받는다\"는데 무엇이 다른가?",
   "object는 모든 타입의 최상위 타입이라 대입은 자유롭지만 그 값으로는 object에 정의된 연산만 허용된다(o.foo()는 오류). Any는 모든 타입과 양방향으로 호환되는 \"검사 탈출구\"라 어떤 연산도 통과하고, 다른 타입에 다시 대입해도 오류가 나지 않아 오류가 전염된다. 타입을 모를 때는 object, 검사를 의도적으로 포기할 때만 Any를 쓴다."
  ],
  [
   "Optional[X]의 정확한 의미와 흔한 오해는?",
   "Optional[X]는 X | None, 즉 \"None일 수 있다\"는 뜻이지 \"생략 가능한 인자\"라는 뜻이 아니다. 기본값이 None이어도 힌트에 None을 명시해야 하며(암묵적 Optional은 PEP 484 개정으로 폐지, mypy도 기본 거부), 사용 전에 is None으로 좁혀야(narrowing) 검사기가 통과시킨다."
  ],
  [
   "타입 힌트 문법은 버전별로 어떻게 단순해졌나? 핵심 4단계를 들라.",
   "① 3.9 PEP 585: typing.List 대신 내장 list[int], dict[str, int] ② 3.10 PEP 604: Union[X, Y] 대신 X | Y ③ 3.12 PEP 695: TypeVar 선언 없이 def f[T](x: T) -> T, type 별칭 문 ④ 3.14 PEP 649·749: 어노테이션 지연 평가로 전방 참조에 문자열 따옴표가 필요 없음."
  ],
  [
   "3.14의 어노테이션 지연 평가(PEP 649·749)는 어떻게 동작하며 from __future__ import annotations와 무엇이 다른가?",
   "컴파일러가 어노테이션 식을 __annotate__ 함수로 감싸 두고 __annotations__를 처음 읽을 때 평가한다. annotationlib.get_annotations()는 Format.VALUE(실제 값)·FORWARDREF(정의 안 된 이름은 ForwardRef로)·STRING(문자열) 형식을 고를 수 있다. PEP 563 future import는 모든 어노테이션을 문자열로 바꿔 런타임 사용 라이브러리를 깨뜨렸고, PEP 749에 따라 3.13 지원 종료 이후 DeprecationWarning을 거쳐 제거될 예정이다."
  ],
  [
   "기존 대규모 코드베이스에 타입 힌트를 도입하는 전략은?",
   "① 경계부터: 공개 API·모듈 경계·외부 입력(JSON·설정) 파싱 지점에 먼저 붙이고 내부는 추론에 맡긴다 ② 엄격도를 모듈별로 올린다(새 코드 strict, 레거시는 overrides로 완화) ③ CI에서 검사기를 게이트로 돌리고 오류 기준선을 줄여 간다 ④ 외부 입력은 Any가 전염되므로 TypedDict·pydantic으로 경계에서 검증한다 ⑤ 라이브러리는 py.typed(PEP 561)로 타입 정보를 배포한다."
  ]
 ],
 "notes": "## 1. 개념: 점진적 타이핑\n- PEP 484(2014, Python 3.5)가 정한 타입 힌트는 **점진적 타이핑**(gradual typing)이다. 힌트가 없는 함수는 암묵적 Any로 취급되어 검사기가 그냥 통과시키고, 힌트를 붙인 만큼만 검사 범위가 넓어진다. 그래서 수십만 줄 코드에도 조금씩 들일 수 있다.\n- 인터프리터는 힌트를 **강제하지 않는다**. 어노테이션은 함수·클래스·모듈의 __annotations__에 저장되는 메타데이터일 뿐 실행 경로에 끼어들지 않는다. 정적 검사는 mypy·pyright·ty 같은 외부 도구가, 런타임 검증은 pydantic·dataclass 변환기처럼 어노테이션을 읽는 라이브러리가 맡는다.\n- 계보: PEP 3107(3.0, 함수 어노테이션 문법만) → PEP 484(3.5, 의미 부여) → PEP 526(3.6, 변수 어노테이션) → PEP 563(3.7, future import로 문자열화) → PEP 649·749(3.14, 지연 평가).\n\n~~~python\nfrom typing import get_type_hints\n\ndef scale(x: int, factor: float = 1.0) -> float:\n    return x * factor\n\nprint(scale(\"ab\", 3))                    # → ababab  (힌트는 강제되지 않음)\nprint(scale.__annotations__[\"x\"])        # → <class 'int'>\nprint(get_type_hints(scale)[\"return\"])   # → <class 'float'>\nassert scale(\"ab\", 3) == \"ababab\"\n~~~\n\n## 2. 핵심 타입 개념\n- **Any vs object**: object는 최상위 타입이라 무엇이든 대입되지만 그 값으로는 object의 연산만 허용된다. Any는 모든 타입과 양방향 호환되는 탈출구라 어떤 연산도 통과하고, Any 값을 int 변수에 넣어도 조용하다. 그래서 Any는 전염된다(json.loads의 반환값이 대표적).\n- **Optional[X] = X | None**: \"생략 가능\"이 아니라 \"None 허용\"이다. 사용 전에 if x is None 같은 검사로 **좁히기**(narrowing)를 해야 한다. 검사기는 isinstance·is None·리터럴 비교·match 문을 따라 흐름별 타입을 계산한다.\n- **명목적 vs 구조적**: 기본은 클래스 상속 관계로 판단(명목적), Protocol은 메서드 모양으로 판단(구조적, 고급 타입 주제).\n\n~~~python\nfrom mypy import api\n\nsrc = '''\nfrom typing import Any\ndef f(a: Any, o: object, name: str | None) -> int:\n    a.anything()        # Any: 검사가 꺼짐\n    o.anything()        # object: 정의되지 않은 속성\n    return len(name)    # None 가능성을 좁히지 않음\n'''\nout, err, code = api.run([\"-c\", src, \"--no-error-summary\", \"--cache-dir=/dev/null\"])\nfor line in out.splitlines():\n    print(line.split(\": error: \")[1])\n# → \"object\" has no attribute \"anything\"  [attr-defined]\n# → Argument 1 to \"len\" has incompatible type \"str | None\"; expected \"Sized\"  [arg-type]\nprint(\"종료 코드\", code)   # → 종료 코드 1\n~~~\n\n## 3. 문법의 진화\n| 버전 | 변화 | 근거 |\n|---|---|---|\n| 3.5 | typing 모듈, 함수 힌트 | PEP 484 |\n| 3.6 | 변수 어노테이션 x: int = 0 | PEP 526 |\n| 3.8 | Protocol, TypedDict, Literal, Final | PEP 544·589·586·591 |\n| 3.9 | 내장 제네릭 list[int], dict[str, int] | PEP 585 |\n| 3.10 | 유니온 연산자 표기(int or None 대신 파이프), ParamSpec | PEP 604·612 |\n| 3.11 | Self, Required·NotRequired, LiteralString | PEP 673·655·675 |\n| 3.12 | def f[T], type 별칭 문 | PEP 695 |\n| 3.13 | TypeIs, 타입 매개변수 기본값, ReadOnly, warnings.deprecated | PEP 742·696·705·702 |\n| 3.14 | 어노테이션 지연 평가, annotationlib | PEP 649·749 |\n| 3.15 | TypedDict closed·extra_items, TypeForm, disjoint_base | PEP 728·747·800 |\n\n## 4. 정적 검사기 비교\n| 검사기 | 구현·주체 | 특징 |\n|---|---|---|\n| mypy | Python(mypyc 컴파일), 커뮤니티 | 레퍼런스 구현, 플러그인(Django·pydantic), 모듈별 설정 |\n| pyright | TypeScript, Microsoft | VS Code Pylance의 엔진, 빠른 증분 검사, 추론이 적극적 |\n| ty | Rust, Astral | 2025.12 베타 공개, mypy·pyright 대비 10~60배 빠르다고 발표, 언어 서버 일체형 |\n| pyrefly | Rust, Meta | 대규모 모노레포용 고속 검사기 |\n- 같은 코드라도 검사기마다 추론 규칙(빈 리스트 추론, 좁히기 범위)이 달라 결과가 다를 수 있다. 팀은 하나를 기준으로 정하고 CI에 고정 버전으로 둔다. 공통 규칙은 typing 명세(Typing Council, PEP 729)로 수렴 중이다.\n\n## 5. 3.14 지연 평가\n- 3.13까지는 def 실행 시점에 어노테이션 식을 즉시 평가했다. 그래서 자기 클래스를 가리키려면 \"Node\"처럼 문자열로 써야 했고, 타입 전용 임포트도 런타임 비용·순환 임포트를 만들었다. PEP 563(모두 문자열화)은 런타임에 어노테이션을 쓰는 라이브러리와 충돌해 기본값이 되지 못했다.\n- 3.14는 어노테이션을 __annotate__ 함수에 담아 두고 처음 접근할 때 평가한다. annotationlib.get_annotations(obj, format=...)으로 VALUE·FORWARDREF·STRING 중 고른다.\n\n~~~python\n# Python 3.14\nimport annotationlib\nfrom annotationlib import Format\n\nclass Node:\n    def link(self, other: Node, meta: Missing) -> None: ...   # 전방 참조, 따옴표 불필요\n\nf = Node.link\nprint(annotationlib.get_annotations(f, format=Format.STRING))\n# → {'other': 'Node', 'meta': 'Missing', 'return': 'None'}\nref = annotationlib.get_annotations(f, format=Format.FORWARDREF)[\"meta\"]\nprint(type(ref).__name__, ref.__forward_arg__)   # → ForwardRef Missing\ntry:\n    f.__annotations__                             # VALUE 형식: 실제 평가\nexcept NameError as e:\n    print(\"VALUE:\", e)                            # → VALUE: name 'Missing' is not defined\n~~~\n\n## 6. 도입 전략과 함정\n- **경계부터**: 공개 API, 모듈 경계, 외부 입력 파싱 지점에 먼저 힌트를 붙인다. 지역 변수는 추론에 맡긴다.\n- **엄격도 단계화**: 새 패키지는 strict, 레거시는 모듈별 overrides로 완화하고 오류 기준선을 CI에서 줄여 간다.\n- **Any 누수 차단**: 외부 데이터는 경계에서 TypedDict·dataclass·pydantic 모델로 바꿔 내부로 Any가 퍼지지 않게 한다. cast와 type: ignore는 사유 주석과 함께 최소한으로.\n- 라이브러리는 py.typed 마커(PEP 561)를 넣어야 사용자 검사기가 힌트를 읽는다.\n\n## 7. 버전별 변화·최신 동향\n- 3.14: 지연 평가 기본, typing.Union과 types.UnionType이 같은 타입으로 통합(3.14에서 실행 확인). future import는 3.13 지원 종료 이후 폐기 경고를 거쳐 최소 두 릴리스 뒤 제거 예정(PEP 749).\n- 3.15(2026.10): TypedDict closed·extra_items(PEP 728), TypeForm(PEP 747).\n- 도구: Rust 기반 고속 검사기 경쟁(ty, pyrefly). ty는 2026.12.1 1.0 안정판이 나왔다는 릴리스 기록이 있다(확인 필요).\n\n> 기술사 포인트: \"힌트는 런타임에 강제되지 않는 메타데이터, 검사는 외부 도구\"라는 구분을 먼저 세우고, Any와 object의 차이·점진적 도입 전략·3.14 지연 평가를 근거 PEP와 함께 쓰면 깊이가 드러난다.",
 "sum": "타입 힌트는 PEP 484의 점진적 타이핑으로, 인터프리터는 강제하지 않고 mypy·pyright·ty 같은 외부 검사기가 정적으로 검사한다. Any는 검사 탈출구라 전염되고 object는 안전한 최상위 타입이다. 3.14부터 어노테이션은 지연 평가(PEP 649·749)되어 전방 참조가 자연스러워졌고, 도입은 경계부터 단계적으로 한다.",
 "essay": {
  "q": "파이썬 타입 힌트에 대하여 가. 점진적 타이핑의 개념과 런타임 비강제 원칙 나. Any와 object의 차이 및 Optional의 의미 다. Python 3.14 어노테이션 지연 평가(PEP 649·749)의 동작과 의의 라. 대규모 코드베이스 도입 전략을 설명하시오.",
  "intro": "동적 타입 언어의 유연성을 유지하면서 대규모 협업의 안정성을 얻기 위해 PEP 484가 점진적 타이핑을 도입했다.",
  "body": [
   "점진적 타이핑: 힌트 없는 코드는 암묵적 Any, 어노테이션은 __annotations__ 메타데이터, 검사는 mypy·pyright·ty 등 외부 도구",
   "Any(양방향 호환·전염) vs object(최상위 타입·연산 제한), Optional은 X | None이며 좁히기 필요",
   "3.14 지연 평가: __annotate__ 함수, annotationlib Format VALUE·FORWARDREF·STRING, PEP 563 문자열화의 한계와 폐기 예정",
   "도입 전략: 경계부터, 모듈별 엄격도, CI 게이트·기준선, 외부 입력 검증으로 Any 차단, py.typed"
  ],
  "concl": "타입 힌트는 실행을 바꾸지 않는 설계 문서이자 검증 가능한 계약이므로, 경계에서 시작해 CI로 지키는 운영 체계와 함께 도입해야 효과가 난다.",
  "kw": [
   "PEP 484",
   "점진적 타이핑",
   "Any",
   "object",
   "Optional",
   "mypy",
   "PEP 649",
   "annotationlib",
   "py.typed"
  ]
 },
 "rel": [
  "eg-typing-adv",
  "eg-quality",
  "lc-func"
 ]
},
{
 "id": "eg-typing-adv",
 "s": "eg",
 "area": "타입 시스템",
 "title": "고급 타입: 제네릭·프로토콜",
 "kw": [
  "PEP 695",
  "TypeVar 변성",
  "Protocol",
  "TypedDict",
  "ParamSpec",
  "Self",
  "TypeIs",
  "TypeForm"
 ],
 "cues": [
  [
   "PEP 695(3.12) 제네릭 문법이 기존 TypeVar 방식보다 나은 점은?",
   "① T = TypeVar(\"T\")를 모듈 전역에 따로 선언하지 않고 class Box[T], def f[T]처럼 쓰임새 자리에서 선언한다 ② 타입 매개변수가 별도 어노테이션 스코프에 생겨 이름 충돌·스코프 혼동이 없다 ③ 변성을 수동 지정하지 않고 사용처로부터 추론한다 ④ type 문은 TypeAliasType을 만들고 값을 지연 평가해 재귀·전방 참조 별칭이 가능하다. 3.13 PEP 696으로 [T = int] 같은 기본값도 지정할 수 있다."
  ],
  [
   "list[int]를 list[float] 매개변수에 넘기면 오류인데 Sequence[float]에는 되는 이유는? (변성)",
   "list는 가변이라 불변(invariant)이다. list[int]를 list[float]로 받아들이면 함수가 3.5를 append해 int 리스트를 오염시킬 수 있기 때문이다. Sequence는 읽기 전용이라 공변(covariant)이어서 하위 타입 원소의 시퀀스를 상위 타입 시퀀스로 안전하게 볼 수 있다. 반대로 Callable의 인자 자리는 반공변이라 object를 받는 함수를 int를 받는 함수 자리에 쓸 수 있다."
  ],
  [
   "Protocol(PEP 544)은 ABC와 어떻게 다르며 runtime_checkable의 함정은?",
   "ABC는 상속·register로 관계를 맺는 명목적 서브타이핑이고, Protocol은 필요한 메서드·속성 모양만 맞으면 상속 없이 호환되는 구조적 서브타이핑(정적 덕 타이핑)이다. @runtime_checkable을 붙이면 isinstance가 가능하지만 메서드 이름이 있는지만 보고 시그니처·반환 타입은 검사하지 않아, 모양만 비슷한 객체도 True가 된다."
  ],
  [
   "ParamSpec(PEP 612)과 Concatenate는 어떤 문제를 푸는가?",
   "데코레이터가 Callable[..., R]로 감싸면 원래 함수의 매개변수 정보가 사라져 호출 검사가 꺼진다. ParamSpec P로 매개변수 목록 전체를 변수화하면 Callable[P, R] → Callable[P, R]로 시그니처가 보존되고, 내부 함수는 *args: P.args, **kwargs: P.kwargs로 받는다. Concatenate[Request, P]는 앞에 인자를 추가·제거하는 데코레이터를 표현한다. 3.12부터 def deco[**P, R]처럼 쓸 수 있다."
  ],
  [
   "TypeIs(PEP 742, 3.13)와 TypeGuard의 차이는?",
   "TypeGuard[T]는 True일 때만 인자를 T로 좁히고 False 분기에서는 아무것도 좁히지 않으며, T가 입력 타입의 하위 타입일 필요도 없다. TypeIs[T]는 True면 입력과 T의 교집합으로, False면 입력에서 T를 뺀 타입으로 양쪽 분기를 모두 좁혀 isinstance와 같은 직관적 동작을 한다. 대신 T가 입력 타입과 호환되어야 한다."
  ],
  [
   "Self(3.11), Literal, Final, overload는 각각 언제 쓰나?",
   "① Self(PEP 673): 자기 자신을 반환하는 메서드(빌더, 대체 생성자)에서 하위 클래스 호출 시 하위 타입이 추론되게 ② Literal(PEP 586): \"r\"·\"w\" 같은 허용 값 집합을 타입으로 표현 ③ Final(PEP 591): 재대입·오버라이드 금지 상수 ④ @overload: 인자 타입·리터럴에 따라 반환 타입이 달라지는 함수(open의 모드별 반환)를 여러 시그니처로 선언."
  ]
 ],
 "notes": "## 1. 제네릭과 PEP 695 (3.12)\n- 3.11까지는 T = TypeVar(\"T\")를 모듈 전역에 선언하고 Generic[T]를 상속했다. 선언과 사용이 떨어지고 같은 T를 여러 함수가 공유해 스코프가 모호했다.\n- 3.12(PEP 695)는 class Box[T], def first[T](xs: list[T]) -> T, type Pair[T] = tuple[T, T]를 도입했다. 타입 매개변수는 **어노테이션 스코프**라는 새 스코프에 생기고, 변성은 사용처에서 **추론**한다.\n- 경계 [T: Hashable], 제약 [T: (int, str)], 3.13 PEP 696 기본값 [T = int]. type 문이 만드는 TypeAliasType은 값을 __value__에 지연 평가해 재귀 별칭을 정의할 수 있다.\n\n~~~python\nfrom collections.abc import Callable\n\nclass Box[T]:\n    def __init__(self, item: T) -> None:\n        self.item = item\n    def map[U](self, f: Callable[[T], U]) -> \"Box[U]\":\n        return Box(f(self.item))\n\ntype Json = dict[str, Json] | list[Json] | str | int | float | bool | None   # 재귀 별칭\n\nb = Box(21).map(lambda x: x * 2)\nprint(b.item)                                     # → 42\nprint(Box.__type_params__, Box.map.__type_params__)   # → (T,) (U,)\nT = Box.__type_params__[0]\nprint(T.__infer_variance__)                       # → True  (변성 자동 추론)\nprint(type(Json).__name__, Json.__value__)\n# → TypeAliasType dict[str, Json] | list[Json] | str | int | float | bool | None\n~~~\n\n## 2. 변성(variance)\n| 종류 | 의미 | 예 | 이유 |\n|---|---|---|---|\n| 공변 | A가 B의 하위면 G[A]도 G[B]의 하위 | Sequence, tuple, frozenset, 반환 타입 | 읽기만 하므로 안전 |\n| 반공변 | 방향이 뒤집힘 | Callable의 인자 자리 | 더 넓게 받는 함수는 좁은 자리에 대체 가능 |\n| 불변 | 정확히 같아야 함 | list, dict, set | 읽기·쓰기 둘 다 하므로 어느 방향도 안전하지 않음 |\n- 실무 규칙: 함수 매개변수는 **추상적이고 읽기 전용인 타입**(Sequence, Mapping, Iterable)으로 받고, 반환은 구체 타입으로 준다. 그러면 공변성 덕분에 호출자가 자유로워진다.\n\n## 3. Protocol: 구조적 서브타이핑 (PEP 544, 3.8)\n- 덕 타이핑을 정적으로 표현한다. 필요한 메서드 모양만 맞으면 상속 없이 호환된다. 서드파티 클래스를 수정하지 않고도 인터페이스에 맞출 수 있어 의존성 역전에 유리하다.\n- 정적 검사기는 시그니처까지 비교하지만, @runtime_checkable의 isinstance는 **메서드 이름의 존재만** 본다. 아래 한 블록에서 변성·Protocol의 정적 판정과 런타임 판정을 비교한다.\n\n~~~python\nfrom typing import Protocol, runtime_checkable\nfrom mypy import api\n\nsrc = '''\nfrom collections.abc import Sequence, Callable\nfrom typing import Protocol\ndef mean(xs: list[float]) -> float: return sum(xs) / len(xs)\ndef mean_ro(xs: Sequence[float]) -> float: return sum(xs) / len(xs)\ndef apply(f: Callable[[int], None]) -> None: f(1)\ndef on_obj(x: object) -> None: ...\ndef on_bool(x: bool) -> None: ...\nclass Closable(Protocol):\n    def close(self) -> None: ...\nclass File:\n    def close(self) -> None: ...\nclass Door:\n    def close(self, force: bool) -> int: return 0\ndef shutdown(c: Closable) -> None: c.close()\nints: list[int] = [1, 2]\nmean(ints)          # 17행: 불변 list\nmean_ro(ints)       # 18행: 공변 Sequence\napply(on_obj)       # 19행: 반공변, 더 넓게 받는 함수\napply(on_bool)      # 20행: 더 좁게 받는 함수\nshutdown(File())    # 21행: 모양 일치\nshutdown(Door())    # 22행: 시그니처 불일치\n'''\nout, _, _ = api.run([\"-c\", src, \"--no-error-summary\", \"--cache-dir=/dev/null\"])\nfor line in out.splitlines():\n    if \": error: \" in line:\n        loc, msg = line.split(\": error: \")\n        print(loc.split(\":\")[1], msg.split(\";\")[0])\n# → 17 Argument 1 to \"mean\" has incompatible type \"list[int]\"\n# → 20 Argument 1 to \"apply\" has incompatible type \"Callable[[bool], None]\"\n# → 22 Argument 1 to \"shutdown\" has incompatible type \"Door\"\n\n@runtime_checkable\nclass Closable(Protocol):\n    def close(self) -> None: ...\nclass Door:\n    def close(self, force: bool) -> int: return 0\nprint(isinstance(Door(), Closable), isinstance(42, Closable))   # → True False  (런타임은 이름만 확인)\n~~~\n- mypy가 덧붙이는 메모(list is invariant, 시그니처 비교)는 생략했다.\n\n## 4. 표현력을 높이는 특수 형식\n| 형식 | PEP·버전 | 해결하는 문제 |\n|---|---|---|\n| TypedDict | 589(3.8), 655(3.11), 705 ReadOnly(3.13), 728(3.15) | JSON 같은 dict의 키별 타입 |\n| ParamSpec·Concatenate | 612(3.10) | 데코레이터의 시그니처 보존 |\n| Self | 673(3.11) | 메서드 체이닝·대체 생성자의 하위 타입 반환 |\n| Literal·Final | 586·591(3.8) | 허용 값 집합, 재대입 금지 상수 |\n| @overload | 484 | 인자에 따라 달라지는 반환 타입 |\n| TypeIs | 742(3.13) | 양쪽 분기를 좁히는 사용자 정의 타입 가드 |\n| TypeForm | 747(3.15) | 타입 식 자체를 값으로 받는 함수(cast, 검증기) |\n\n~~~python\nfrom mypy import api\n\nsrc = '''\nimport functools\nfrom typing import Callable, Self, TypeIs, reveal_type\ndef logged[**P, R](f: Callable[P, R]) -> Callable[P, R]:\n    @functools.wraps(f)\n    def inner(*args: P.args, **kwargs: P.kwargs) -> R:\n        return f(*args, **kwargs)\n    return inner\n@logged\ndef add(x: int, y: int = 0) -> int: return x + y\ndef is_str(v: object) -> TypeIs[str]: return isinstance(v, str)\ndef g(v: int | str) -> None:\n    if is_str(v): reveal_type(v)\n    else: reveal_type(v)\nclass Builder:\n    def set(self, k: str) -> Self: return self\nclass Sub(Builder): ...\nreveal_type(add)\nreveal_type(Sub().set(\"a\"))\nadd(\"x\")\n'''\nout, _, _ = api.run([\"-c\", src, \"--no-error-summary\", \"--cache-dir=/dev/null\"])\nfor line in out.splitlines():\n    print(line.split(\": \", 2)[2])\n# → Revealed type is \"str\"\n# → Revealed type is \"int\"\n# → Revealed type is \"def (x: int, y: int =) -> int\"\n# → Revealed type is \"__main__.Sub\"\n# → Argument 1 to \"add\" has incompatible type \"str\"; expected \"int\"  [arg-type]\n~~~\n- TypeIs는 양쪽 분기를 좁히고, ParamSpec은 add의 시그니처를 보존해 add(\"x\")를 잡으며, Self는 하위 클래스 타입을 돌려준다.\n\n## 5. 설계 판단과 함정\n- 제네릭은 같은 타입이 입력과 출력에 다시 나타날 때만 쓴다. 한 번만 나오면 상위 타입(object, Sequence)으로 충분하다.\n- Protocol은 소비자 쪽 모듈에 작게(메서드 1~3개) 정의한다. 거대한 Protocol은 결국 ABC다.\n- TypedDict는 런타임에 그냥 dict라 검증이 없다. 외부 입력은 pydantic 같은 런타임 검증이 따로 필요하다.\n\n## 6. 버전별 변화·최신 동향\n- 3.12 PEP 692(**kwargs의 Unpack 타입)·698(@override), 3.13 PEP 696·742·705, 3.15 PEP 728·747·800과 TypeVarTuple의 bound·변성 인자 허용.\n\n~~~python\n# Python 3.15\nfrom typing import TypedDict, TypeForm\n\nclass Movie(TypedDict, closed=True):     # 정의된 키 외 금지\n    title: str\n\nclass Tags(TypedDict, extra_items=str):  # 추가 키는 값이 str이면 허용\n    name: str\n\nprint(Movie.__closed__, Tags.__extra_items__)   # → True <class 'str'>\nprint(TypeForm(int | None))                     # → int | None  (런타임엔 그대로 반환)\n~~~\n\n> 기술사 포인트: 변성은 \"가변 컨테이너는 불변, 읽기 전용은 공변, 인자 자리는 반공변\"이라는 원리를 오염 시나리오로 설명하고, Protocol(구조적)과 ABC(명목적)의 선택 기준, PEP 695·742·747의 버전 흐름을 함께 제시하면 고득점 답안이 된다.",
 "sum": "PEP 695(3.12)로 제네릭을 class Box[T]처럼 선언하고 변성을 추론한다. 가변 컨테이너는 불변, 읽기 전용은 공변, 함수 인자 자리는 반공변이다. Protocol은 상속 없는 구조적 서브타이핑이고, ParamSpec·Self·TypeIs·TypeForm 같은 특수 형식이 데코레이터·체이닝·좁히기·타입 값 표현을 정밀하게 만든다.",
 "essay": {
  "q": "파이썬 고급 타입 시스템에 대하여 가. 제네릭과 PEP 695 문법 나. 변성(공변·반공변·불변)의 원리와 예 다. Protocol과 ABC의 비교 라. ParamSpec·TypeIs 등 특수 형식의 활용을 설명하시오.",
  "intro": "타입 힌트가 대규모 코드의 계약 역할을 하려면 재사용 가능한 제네릭과 동적 언어다운 구조적 타입 표현이 필요하다.",
  "body": [
   "PEP 695: class Box[T], def f[T], type 별칭(TypeAliasType 지연 평가), 어노테이션 스코프, 변성 추론, PEP 696 기본값",
   "변성: list 불변(오염 시나리오), Sequence 공변, Callable 인자 반공변, 매개변수는 추상·읽기 전용 타입으로",
   "Protocol(구조적, 상속 불필요, runtime_checkable은 이름만 검사) vs ABC(명목적, register, 기본 구현 제공)",
   "ParamSpec으로 데코레이터 시그니처 보존, TypeIs 양방향 좁히기, Self, Literal·Final·overload, 3.15 TypeForm·TypedDict closed"
  ],
  "concl": "고급 타입은 정확성을 올리지만 복잡도 비용이 있으므로, 공개 API와 재사용 경계에 집중해 쓰는 것이 바람직하다.",
  "kw": [
   "PEP 695",
   "제네릭",
   "공변",
   "반공변",
   "불변",
   "Protocol",
   "구조적 서브타이핑",
   "ParamSpec",
   "TypeIs"
  ]
 },
 "rel": [
  "eg-typing",
  "lc-mro",
  "lc-decorator"
 ]
},
{
 "id": "eg-idiom",
 "s": "eg",
 "area": "설계",
 "title": "파이썬다운 코드와 관용구",
 "kw": [
  "PEP 20",
  "PEP 8",
  "EAFP vs LBYL",
  "언패킹",
  "진리값 판정",
  "덕 타이핑",
  "가변 기본값",
  "bare except"
 ],
 "cues": [
  [
   "EAFP와 LBYL의 차이와, 파이썬이 EAFP를 선호하는 근거는?",
   "LBYL(Look Before You Leap)은 if로 조건을 먼저 검사하고, EAFP(Easier to Ask Forgiveness than Permission)는 일단 시도하고 예외를 잡는다. EAFP는 ① 검사와 사용 사이에 상태가 바뀌는 TOCTOU 경쟁을 피하고 ② 덕 타이핑과 잘 맞으며 ③ 3.11의 \"비용 없는 예외\"로 예외가 드물면 try 진입 비용이 거의 없다. 다만 실패가 흔한 경로라면 예외 생성 비용 때문에 LBYL이나 dict.get 같은 전용 API가 낫다."
  ],
  [
   "가변 기본 인자(def f(x, acc=[]))가 버그를 만드는 원리와 고치는 법은?",
   "기본값 식은 함수 정의(def 실행) 시점에 한 번만 평가되어 함수 객체의 __defaults__에 저장된다. 따라서 호출마다 같은 리스트 객체를 공유해 이전 호출의 결과가 누적된다. 기본값을 None으로 두고 함수 안에서 if acc is None: acc = []로 새 객체를 만든다(또는 3.15의 sentinel 객체)."
  ],
  [
   "파이썬의 진리값 판정 규칙과 그로 인한 흔한 함정은?",
   "bool(x)는 __bool__을 먼저, 없으면 __len__이 0인지 보고, 둘 다 없으면 True다. None, False, 0, 0.0, 빈 문자열·컨테이너는 거짓이다. 그래서 if not value는 \"값이 없음\"과 \"0이나 빈 문자열\"을 구분하지 못한다. 0이 유효한 값이면 if value is None으로 써야 한다."
  ],
  [
   "bare except(except:)나 except BaseException이 위험한 이유는?",
   "except:는 BaseException 전체를 잡아 KeyboardInterrupt(Ctrl+C), SystemExit(sys.exit), GeneratorExit까지 삼킨다. 프로그램이 종료 요청을 무시하고 원인도 숨겨 디버깅이 어려워진다. 예상한 구체 예외만 잡고, 최상위 경계에서도 except Exception으로 기록 후 다시 올린다."
  ],
  [
   "리스트를 순회하면서 그 리스트에서 원소를 지우면 왜 일부를 건너뛰나?",
   "리스트 반복자는 내부 인덱스를 하나씩 증가시킨다. 순회 중 remove로 앞쪽 원소가 빠지면 뒤 원소들이 한 칸씩 당겨져, 다음 인덱스가 원래 바로 다음 원소를 건너뛴다. 컴프리헨션으로 새 리스트를 만들거나 복사본(lst[:])을 순회한다. dict·set은 순회 중 크기가 바뀌면 RuntimeError를 낸다."
  ],
  [
   "PEP 8과 PEP 20은 각각 무엇이고 오늘날 어떻게 지켜지나?",
   "PEP 20(The Zen of Python, Tim Peters)은 import this로 출력되는 19개 설계 경구로 \"명시가 암묵보다 낫다\", \"가독성은 중요하다\" 같은 판단 기준이다. PEP 8은 표준 라이브러리 스타일 가이드로 명명(snake_case 함수, CapWords 클래스, UPPER 상수), 들여쓰기 4칸, None 비교는 is 등을 정한다. 오늘날은 black·ruff format 같은 포맷터와 ruff 같은 린터가 기계적으로 적용한다."
  ]
 ],
 "notes": "## 1. 철학: PEP 20과 PEP 8\n- **PEP 20**(The Zen of Python, Tim Peters): import this로 출력되는 19개 경구. \"Explicit is better than implicit\", \"Readability counts\", \"There should be one-- and preferably only one --obvious way to do it\" 같은 문장은 API 설계 논쟁에서 실제 판단 근거로 인용된다.\n- **PEP 8**: 표준 라이브러리 스타일 가이드. 핵심 동기는 \"코드는 쓰는 것보다 읽히는 일이 훨씬 많다\". 함수·변수 snake_case, 클래스 CapWords, 상수 UPPER_CASE, 들여쓰기 4칸, None 비교는 is. 스스로도 \"어리석은 일관성\"을 경계하며 프로젝트 내부 일관성을 더 중시한다.\n- 오늘날 스타일 논쟁은 black·ruff format 같은 포맷터에 맡기고, 사람은 이름·구조·관용구에 집중한다.\n\n~~~python\nimport io, contextlib\n\nbuf = io.StringIO()\nwith contextlib.redirect_stdout(buf):\n    import this                     # 임포트 부수효과로 Zen을 출력\nlines = [l for l in buf.getvalue().splitlines() if l.strip()]\nprint(lines[0])                     # → The Zen of Python, by Tim Peters\nprint(len(lines) - 1)               # → 19\nprint(lines[2])                     # → Explicit is better than implicit.\n~~~\n\n## 2. EAFP vs LBYL\n| 기준 | LBYL (먼저 검사) | EAFP (시도 후 예외 처리) |\n|---|---|---|\n| 형태 | if key in d: v = d[key] | try: v = d[key] / except KeyError |\n| 경쟁 조건 | 검사와 사용 사이 상태 변화(TOCTOU) 위험 | 원자적 시도라 안전 |\n| 성능 | 항상 검사 비용 2회(검사+사용) | 성공 경로는 1회, 3.11부터 try 진입 비용 거의 0, 실패 시 예외 생성 비용 |\n| 적합 | 실패가 흔한 경로, 부작용 전 사전 검증 | 실패가 드문 경로, 파일·네트워크·덕 타이핑 |\n- 가장 좋은 선택은 종종 **의도를 드러내는 전용 API**다: dict.get, setdefault, collections.Counter·defaultdict, contextlib.suppress.\n\n~~~python\nimport os, tempfile\n\nconfig = {\"port\": \"8080\"}\nport = int(config[\"port\"]) if \"port\" in config else 80    # LBYL\ntry:                                                       # EAFP\n    timeout = int(config[\"timeout\"])\nexcept KeyError:\n    timeout = 30\nprint(port, timeout, config.get(\"retries\", 3))             # → 8080 30 3\n\n# os.path.exists 후 open 하면 그 사이 파일이 사라질 수 있다(TOCTOU) → 그냥 열고 예외를 잡는다\npath = os.path.join(tempfile.mkdtemp(), \"missing.txt\")\ntry:\n    with open(path) as f:\n        data = f.read()\nexcept FileNotFoundError:\n    data = \"\"\nprint(repr(data))                                          # → ''\n~~~\n\n## 3. 핵심 관용구\n| 비관용적 | 관용적 | 이유 |\n|---|---|---|\n| for i in range(len(xs)): xs[i] | for i, x in enumerate(xs) | 인덱스 실수 제거 |\n| 인덱스로 두 리스트 병렬 접근 | zip(a, b, strict=True) | 길이 불일치를 오류로(PEP 618, 3.10) |\n| tmp로 교환 | a, b = b, a | 튜플 언패킹 |\n| first = xs[0]; rest = xs[1:] | first, *rest = xs | 확장 언패킹(PEP 3132) |\n| if len(xs) == 0 | if not xs | 진리값 프로토콜 |\n| 루프에서 문자열 += | \"\".join(parts) | 반복 복사 O(n^2) 회피 |\n| f = open(); ...; f.close() | with open() as f | 예외에도 자원 해제 |\n| type(x) == list | isinstance(x, Sequence) 또는 덕 타이핑 | 하위 타입·대체 구현 허용 |\n| get_x()/set_x() 메서드 | property | 필요할 때 접근 로직 추가, 호출 문법 유지 |\n\n~~~python\nfrom collections.abc import Sequence\n\nnames, scores = [\"kim\", \"lee\"], [90, 85]\nfor rank, (n, s) in enumerate(zip(names, scores, strict=True), start=1):\n    print(rank, n, s)                       # → 1 kim 90 / 2 lee 85\ntry:\n    list(zip(names, [1], strict=True))\nexcept ValueError as e:\n    print(\"ValueError:\", e)                 # → ValueError: zip() argument 2 is shorter than argument 1\nhead, *mid, tail = range(5)\nprint(head, mid, tail)                      # → 0 [1, 2, 3] 4\n\nclass Basket:\n    def __init__(self, items): self.items = items\n    def __len__(self): return len(self.items)   # __bool__ 없으면 __len__으로 판정\nprint(bool(Basket([])), bool(Basket([1])))      # → False True\ncount = 0\nprint(\"없음\" if not count else count, \"없음\" if count is None else count)   # → 없음 0\n~~~\n- 마지막 줄이 진리값 함정이다: if not count는 0을 \"없음\"으로 오판한다.\n\n## 4. 덕 타이핑\n- \"오리처럼 걷고 꽥꽥거리면 오리\". 타입 이름이 아니라 **필요한 연산의 존재**에 기대어 코드를 쓴다. 파일처럼 read()가 있으면 io.StringIO도 소켓 래퍼도 받는다. 정적 검사와는 Protocol로 연결된다.\n- 타입 검사가 꼭 필요하면 구체 클래스 대신 collections.abc의 추상 타입으로 isinstance를 한다.\n\n## 5. 흔한 안티패턴\n- **가변 기본값**: 기본값은 def 시점에 한 번 평가되어 __defaults__에 저장, 호출 간 공유된다.\n- **와일드카드 import**: 이름 출처가 사라지고 이름 충돌·린터 무력화. __all__이 없으면 _로 시작하지 않는 모든 이름이 들어온다.\n- **bare except**: KeyboardInterrupt·SystemExit까지 삼킨다.\n- **순회 중 수정**: 리스트는 원소를 건너뛰고, dict·set은 RuntimeError.\n\n~~~python\ndef append_bad(x, acc=[]):\n    acc.append(x)\n    return acc\nappend_bad(1); append_bad(2)\nprint(append_bad.__defaults__)        # → ([1, 2],)  호출 간 공유\n\ndef append_ok(x, acc=None):\n    acc = [] if acc is None else acc\n    acc.append(x)\n    return acc\nassert append_ok(1) == [1] and append_ok(2) == [2]\n\nnums = [1, 2, 2, 3, 4]\nfor n in nums:\n    if n % 2 == 0:\n        nums.remove(n)\nprint(nums)                           # → [1, 2, 3]  두 번째 2를 건너뜀\nprint([n for n in [1, 2, 2, 3, 4] if n % 2])   # → [1, 3]\n\ntry:\n    raise KeyboardInterrupt\nexcept Exception:\n    print(\"여기로 오지 않음\")\nexcept BaseException as e:\n    print(type(e).__name__, \"is Exception?\", isinstance(e, Exception))   # → KeyboardInterrupt is Exception? False\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.8 대입 표현식 := (PEP 572), 3.10 match 문(PEP 634)과 zip strict(PEP 618), 3.11 비용 없는 예외(예외 테이블).\n- 3.14: 괄호 없는 except A, B(as가 없을 때, PEP 758), finally를 빠져나가는 return·break·continue에 SyntaxWarning(PEP 765).\n- 3.15: 다른 언어 습관을 짚는 오류 메시지 개선(list에 push를 부르면 append를 제안), sentinel 내장 타입(PEP 661)으로 \"값 없음\" 표현이 명확해짐.\n\n> 기술사 포인트: 관용구를 나열하기보다 \"왜\"를 붙인다. EAFP는 TOCTOU 회피와 덕 타이핑, 가변 기본값은 def 시점 평가, 순회 중 수정은 반복자의 인덱스 증가라는 내부 원리로 설명하면 단순 스타일 문제가 설계 판단으로 격상된다.",
 "sum": "파이썬다운 코드는 PEP 20의 가독성·명시성 원칙과 PEP 8 스타일 위에서, EAFP·언패킹·enumerate·zip(strict)·with·진리값 프로토콜·덕 타이핑을 쓰는 것이다. 가변 기본값(def 시점 평가), bare except(BaseException 포획), 순회 중 수정(인덱스 건너뜀)은 내부 동작에서 비롯된 대표 함정이다.",
 "essay": {
  "q": "파이썬다운(Pythonic) 코드에 대하여 가. PEP 20과 PEP 8의 역할 나. EAFP와 LBYL의 비교와 선택 기준 다. 대표 관용구와 그 근거 라. 흔한 안티패턴의 발생 원리와 개선 방안을 설명하시오.",
  "intro": "파이썬은 \"하나의 분명한 방법\"과 가독성을 언어 철학으로 내세우며, 이를 관용구로 공유해 협업 비용을 낮춘다.",
  "body": [
   "PEP 20(19개 경구, 판단 기준)과 PEP 8(명명·들여쓰기·is None), 포맷터·린터로 자동화",
   "EAFP vs LBYL: TOCTOU, 덕 타이핑, 3.11 비용 없는 예외, 실패 빈도에 따른 선택, 전용 API(get·setdefault·suppress)",
   "관용구: enumerate, zip strict(PEP 618), 확장 언패킹(PEP 3132), join, with, 진리값 프로토콜(__bool__→__len__), property",
   "안티패턴: 가변 기본값(__defaults__ 공유), 와일드카드 import, bare except(KeyboardInterrupt), 순회 중 수정"
  ],
  "concl": "관용구는 취향이 아니라 언어의 실행 모델에 맞춘 안전한 기본값이므로, 린터 규칙과 코드 리뷰 기준으로 팀에 내재화해야 한다.",
  "kw": [
   "PEP 20",
   "PEP 8",
   "EAFP",
   "LBYL",
   "TOCTOU",
   "enumerate",
   "zip strict",
   "가변 기본값",
   "bare except"
  ]
 },
 "rel": [
  "eg-patterns",
  "lc-exception",
  "eg-quality"
 ]
},
{
 "id": "eg-patterns",
 "s": "eg",
 "area": "설계",
 "title": "파이썬식 디자인 패턴",
 "kw": [
  "일급 함수",
  "전략·커맨드",
  "모듈 싱글턴",
  "classmethod 팩토리",
  "옵저버·weakref",
  "의존성 주입",
  "__init_subclass__",
  "Norvig"
 ],
 "cues": [
  [
   "Peter Norvig가 지적한 \"동적 언어에서 GoF 패턴이 사라지는 이유\"는?",
   "Norvig(1996, Design Patterns in Dynamic Languages)는 GoF 23개 패턴 중 16개가 Lisp·Dylan에서 보이지 않거나 더 단순해진다고 했다. 원인은 일급 함수·클로저(전략·커맨드), 일급 타입(클래스 자체가 팩토리), 모듈(싱글턴), 동적 타이핑(인터페이스 계층 불필요), 메타프로그래밍(레지스트리·프록시) 같은 언어 기능이 패턴의 구조를 흡수하기 때문이다. 패턴의 의도는 남고 클래스 보일러플레이트가 사라진다."
  ],
  [
   "파이썬에서 전략(Strategy)과 커맨드(Command) 패턴은 어떻게 단순해지나?",
   "전략은 인터페이스·구체 클래스 계층 대신 함수를 인자로 넘기면 된다(sorted의 key, max의 key가 대표적). 매개변수가 필요하면 클로저나 functools.partial로 만든다. 커맨드는 실행할 동작을 호출 가능 객체(함수, partial, __call__ 객체)로 저장하면 되고, 취소가 필요하면 (do, undo) 쌍을 기록한다."
  ],
  [
   "파이썬에서 싱글턴을 구현하는 권장 방법과 __new__ 기반 싱글턴의 문제는?",
   "모듈은 sys.modules에 한 번만 로드되어 캐시되므로 모듈 수준 객체가 자연스러운 싱글턴이다. __new__나 메타클래스로 인스턴스를 하나로 강제하면 __init__이 매번 다시 호출되고, 전역 상태가 숨어 테스트 격리가 어려우며, 하위 클래스·스레드 안전성 문제가 생긴다. 필요하면 functools.cache를 붙인 팩토리 함수나 의존성 주입으로 \"하나만 만들어 전달\"한다."
  ],
  [
   "__init_subclass__(PEP 487, 3.6)로 레지스트리 패턴을 구현하는 원리는?",
   "클래스를 상속해 정의하면 부모의 __init_subclass__가 자식 클래스를 인자로 자동 호출된다. 여기서 class 키워드 인자(class Csv(Codec, name=\"csv\"))를 받아 전역 딕셔너리에 등록하면, 메타클래스 없이 플러그인 자동 등록이 된다. 이후 classmethod 팩토리가 이름으로 클래스를 찾아 인스턴스를 만든다."
  ],
  [
   "GoF 데코레이터 패턴과 파이썬 데코레이터 문법(@)은 어떻게 다른가?",
   "GoF 데코레이터는 같은 인터페이스를 구현한 래퍼 객체로 다른 객체를 감싸 런타임에 책임을 덧붙이는 객체 합성 패턴이다. 파이썬 @데코레이터는 정의 시점에 함수·클래스를 다른 호출 가능 객체로 바꾸는 문법 설탕(f = deco(f))이다. 의도(기능 덧붙이기)는 겹치지만, @는 정의 시점·함수 단위, GoF는 실행 시점·객체 단위라는 차이가 있다."
  ],
  [
   "옵저버 패턴을 파이썬으로 구현할 때 메모리 누수를 막는 방법은?",
   "주체(subject)가 구독자 콜백을 강한 참조로 들고 있으면 구독자가 더는 쓰이지 않아도 수거되지 않는다. weakref.WeakMethod(바운드 메서드용)나 weakref.ref, WeakSet으로 약한 참조를 저장하고, 알림 때 죽은 참조를 정리한다. 바운드 메서드를 그냥 weakref.ref로 잡으면 임시 객체라 즉시 죽으므로 WeakMethod를 써야 한다."
  ]
 ],
 "notes": "## 1. 왜 패턴이 달라지는가\n- GoF 패턴(1994)은 C++·Smalltalk의 제약 속에서 \"변하는 부분을 객체로 분리\"하는 해법이다. Peter Norvig(1996, Design Patterns in Dynamic Languages)는 23개 중 16개가 동적 언어에서 **보이지 않거나 더 단순**해진다고 정리했다.\n- 원인은 언어 기능이다: ① 일급 함수·클로저 ② 일급 타입(클래스도 호출 가능한 객체) ③ 모듈 ④ 덕 타이핑 ⑤ 메타프로그래밍(데코레이터, __init_subclass__, __getattr__). 패턴의 **의도**는 남고 **구조**가 사라진다.\n\n| GoF 패턴 | 파이썬식 대응 | 흡수한 언어 기능 |\n|---|---|---|\n| 전략 | 함수를 인자로(sorted의 key) | 일급 함수 |\n| 커맨드 | 함수·partial·__call__ 객체 | 일급 함수, 클로저 |\n| 싱글턴 | 모듈 수준 객체 | 모듈 캐시(sys.modules) |\n| 팩토리 메서드 | 클래스 자체 전달, classmethod 대체 생성자 | 일급 타입 |\n| 반복자 | 제너레이터 | yield |\n| 템플릿 메서드 | 고차 함수, 또는 ABC | 일급 함수 |\n| 방문자 | functools.singledispatch, match 문 | 동적 디스패치 |\n| 옵저버 | 콜백 목록 + weakref | 일급 함수, 약한 참조 |\n| 프록시 | __getattr__ 위임 | 속성 접근 훅 |\n\n## 2. 전략과 커맨드: 함수가 곧 객체\n- 전략 인터페이스와 구체 클래스 3개 대신 함수 3개면 된다. 상태가 필요하면 클로저나 partial로 매개변수를 묶는다. 상태가 많고 여러 메서드가 필요할 때만 클래스로 올린다.\n- 커맨드는 \"나중에 실행할 동작\"을 호출 가능 객체로 저장한다. 실행 취소는 (do, undo) 쌍의 스택이다.\n\n~~~python\nfrom functools import partial\n\ndef no_discount(total): return total\ndef percent(rate): return lambda total: total * (1 - rate)      # 클로저로 매개변수화\ndef checkout(total, strategy=no_discount): return round(strategy(total), 2)\nprint(checkout(100), checkout(100, percent(0.1)))               # → 100 90.0\n\ndoc, history = [], []\ndef run(do, undo):\n    do(); history.append(undo)\nrun(partial(doc.append, \"a\"), partial(doc.pop))\nrun(partial(doc.append, \"b\"), partial(doc.pop))\nprint(doc)                     # → ['a', 'b']\nhistory.pop()()                # 마지막 커맨드 취소\nprint(doc)                     # → ['a']\n~~~\n\n## 3. 생성 패턴: 모듈 싱글턴, 팩토리, 레지스트리\n- **모듈 싱글턴**: 모듈은 처음 임포트 때 한 번 실행되어 sys.modules에 캐시되므로 모듈 수준 객체(설정, 커넥션 풀)는 자연스럽게 하나다. __new__ 싱글턴은 __init__ 재호출, 숨은 전역 상태, 테스트 격리 문제가 있다.\n- **classmethod 팩토리(대체 생성자)**: dict.fromkeys, datetime.fromisoformat, int.from_bytes처럼 이름 있는 생성 경로를 제공한다. cls를 받으므로 하위 클래스에서 호출하면 하위 클래스 인스턴스가 나온다.\n- **레지스트리**: __init_subclass__(PEP 487, 3.6)는 하위 클래스 정의 시 부모에서 자동 호출된다. 메타클래스 없이 플러그인 자동 등록이 가능하다.\n\n~~~python\nfrom datetime import date\n\nclass Codec:\n    registry: dict[str, type[\"Codec\"]] = {}\n    def __init_subclass__(cls, /, name: str, **kw):\n        super().__init_subclass__(**kw)\n        Codec.registry[name] = cls            # 정의되는 순간 등록\n    @classmethod\n    def for_name(cls, name: str) -> \"Codec\":\n        return cls.registry[name]()          # 이름 → 클래스 → 인스턴스\n\nclass JsonCodec(Codec, name=\"json\"): ...\nclass CsvCodec(Codec, name=\"csv\"): ...\n\nprint(sorted(Codec.registry))                 # → ['csv', 'json']\nprint(type(Codec.for_name(\"csv\")).__name__)   # → CsvCodec\n\nclass MyDate(date): ...\nd = MyDate.fromisoformat(\"2026-12-21\")        # 대체 생성자는 cls를 존중\nprint(type(d).__name__, d)                    # → MyDate 2026-12-21\n~~~\n\n## 4. 행위·구조 패턴: 옵저버, 데코레이터, 의존성 주입\n- **옵저버**: 주체가 콜백을 강한 참조로 들면 구독자가 수거되지 않는 누수가 생긴다. weakref.WeakMethod(바운드 메서드), weakref.ref, WeakSet으로 약하게 잡는다.\n- **데코레이터 패턴 vs @데코레이터**: GoF는 같은 인터페이스의 래퍼 객체로 실행 시점에 책임을 덧붙이는 합성, 파이썬 @는 정의 시점에 f = deco(f)로 바꾸는 문법이다. 실행 중 동적으로 기능을 쌓으려면 여전히 래퍼 객체 합성이 맞다.\n- **의존성 주입(DI)**: 객체가 협력자를 직접 만들지 않고 생성자 인자로 받는다. 타입은 Protocol로 표현하면 상속 없이 가짜 구현으로 교체할 수 있다. 파이썬에서는 대개 DI 프레임워크 없이 \"생성자 주입 + 조립은 main에서\"로 충분하다.\n\n~~~python\nimport gc, weakref\nfrom typing import Protocol\n\nclass Event:\n    def __init__(self): self._subs = []\n    def subscribe(self, cb): self._subs.append(weakref.WeakMethod(cb))\n    def emit(self, value):\n        alive = []\n        for ref in self._subs:\n            cb = ref()\n            if cb is not None:\n                cb(value); alive.append(ref)\n        self._subs = alive                       # 죽은 구독자 정리\n\nclass Panel:\n    def __init__(self, name): self.name = name\n    def on_price(self, p): print(self.name, p)\n\nev, a, b = Event(), Panel(\"A\"), Panel(\"B\")\nev.subscribe(a.on_price); ev.subscribe(b.on_price)\nev.emit(10)                  # → A 10 / B 10\ndel b; gc.collect()\nev.emit(11)                  # → A 11  (B는 수거됨)\nprint(len(ev._subs))         # → 1\n\nclass Clock(Protocol):\n    def now(self) -> float: ...\nclass Token:\n    def __init__(self, deadline: float, clock: Clock):   # 생성자 주입\n        self.deadline, self.clock = deadline, clock\n    def expired(self) -> bool: return self.clock.now() > self.deadline\nclass FakeClock:                                          # 상속 없이 Protocol 충족\n    def __init__(self, t): self.t = t\n    def now(self): return self.t\nassert Token(50, FakeClock(100)).expired() and not Token(50, FakeClock(10)).expired()\n~~~\n\n## 5. 설계 판단\n- 패턴을 먼저 고르지 말고 **변하는 축**을 먼저 찾는다. 변하는 것이 동작 하나면 함수, 동작 묶음과 상태면 클래스, 구현체 집합이면 레지스트리.\n- 클래스 하나에 메서드가 __init__과 하나뿐이면 함수(또는 클로저)로 줄일 신호다.\n- 전역 싱글턴보다 명시적 주입이 테스트와 동시성에 강하다. 숨은 전역은 free-threaded(3.14 공식 지원) 환경에서 경쟁 조건의 근원이 된다.\n\n## 6. 버전별 변화·최신 동향\n- 3.4 functools.singledispatch(PEP 443), 3.6 __init_subclass__(PEP 487), 3.7 dataclasses(PEP 557)로 값 객체 보일러플레이트 제거, 3.8 Protocol(PEP 544)로 DI 경계의 구조적 타입, 3.10 match 문(PEP 634)으로 방문자류 분기.\n\n> 기술사 포인트: \"패턴의 의도는 언어와 무관, 구조는 언어 기능에 따라 사라진다\"는 Norvig의 논지를 축으로, 전략=함수, 싱글턴=모듈, 레지스트리=__init_subclass__, 옵저버=weakref, DI=Protocol처럼 대응표를 제시하면 설계 판단력이 드러난다.",
 "sum": "GoF 패턴의 의도는 유지되지만, 파이썬의 일급 함수·일급 타입·모듈·덕 타이핑·메타프로그래밍이 구조를 흡수한다(Norvig). 전략·커맨드는 함수와 partial, 싱글턴은 모듈, 팩토리는 classmethod, 레지스트리는 __init_subclass__, 옵저버는 weakref, 의존성 주입은 생성자 인자와 Protocol로 단순하게 구현한다.",
 "essay": {
  "q": "동적 언어 파이썬에서의 디자인 패턴에 대하여 가. GoF 패턴이 단순화·소멸되는 이유(Norvig) 나. 전략·커맨드·싱글턴·팩토리의 파이썬식 구현 다. 옵저버와 의존성 주입 구현 시 고려사항 라. 패턴 적용의 설계 판단 기준을 설명하시오.",
  "intro": "디자인 패턴은 언어의 제약을 보완하는 해법이므로, 언어 기능이 풍부한 파이썬에서는 같은 의도를 더 적은 구조로 달성한다.",
  "body": [
   "Norvig: GoF 23개 중 16개가 동적 언어에서 불필요·단순화, 일급 함수·일급 타입·모듈·메타프로그래밍",
   "전략·커맨드=함수·클로저·partial, 싱글턴=모듈 캐시(sys.modules), 팩토리=classmethod 대체 생성자, 레지스트리=__init_subclass__",
   "옵저버: 강한 참조 누수와 weakref.WeakMethod, DI: 생성자 주입·Protocol로 가짜 구현 교체·main에서 조립",
   "판단 기준: 변하는 축 식별, 메서드 하나짜리 클래스는 함수로, 숨은 전역보다 명시적 주입, free-threaded 대비"
  ],
  "concl": "파이썬에서 좋은 설계는 패턴 이름보다 언어 기능을 활용해 의도를 가장 적은 구조로 드러내는 것이며, 그만큼 테스트와 변경이 쉬워진다.",
  "kw": [
   "Norvig",
   "GoF",
   "일급 함수",
   "전략",
   "싱글턴",
   "__init_subclass__",
   "classmethod",
   "weakref",
   "의존성 주입"
  ]
 },
 "rel": [
  "eg-idiom",
  "lc-decorator",
  "lc-metaclass"
 ]
},
{
 "id": "eg-api",
 "s": "eg",
 "area": "설계",
 "title": "모듈·API 설계와 하위 호환",
 "kw": [
  "src 레이아웃",
  "__all__",
  "_접두사",
  "키워드 전용 인자",
  "위치 전용 인자",
  "warnings.deprecated",
  "PEP 387",
  "SemVer"
 ],
 "cues": [
  [
   "src 레이아웃이 평면(flat) 레이아웃보다 권장되는 이유는?",
   "평면 레이아웃은 저장소 루트에서 테스트를 돌리면 현재 디렉터리가 sys.path에 들어가 설치되지 않은 소스가 그대로 임포트된다. 그래서 패키징 누락(빠진 파일, 잘못된 패키지 데이터)을 테스트가 잡지 못한다. src/ 아래에 패키지를 두면 설치(pip install -e . 포함)해야만 임포트되므로, 테스트가 사용자가 받게 될 설치본을 검증한다."
  ],
  [
   "파이썬에서 공개/비공개 API 경계는 무엇으로 표현하며, 언어가 강제하나?",
   "① 밑줄 접두사(_name)는 비공개 관례로, from m import *에서 제외되지만 접근 자체는 막지 않는다 ② __all__은 star import 대상이자 문서·검사기가 공개 API로 보는 목록이다 ③ 비공개 구현은 _internal 같은 하위 모듈로 분리하고 패키지 __init__에서 공개 이름만 재수출한다. __name 맹글링은 상속 시 이름 충돌 방지용이지 보안 수단이 아니다."
  ],
  [
   "키워드 전용 인자와 위치 전용 인자가 API 확장성과 하위 호환에 기여하는 방식은?",
   "키워드 전용(* 뒤, PEP 3102)은 호출자가 이름으로만 넘기게 해, 나중에 매개변수 순서를 바꾸거나 중간에 추가해도 기존 호출이 깨지지 않고 불리언 플래그의 의미도 호출부에서 드러난다. 위치 전용(/ 앞, PEP 570, 3.8)은 이름으로 넘길 수 없게 해, 매개변수 이름을 자유롭게 바꿀 수 있고 **kwargs와 이름이 충돌하지 않는다."
  ],
  [
   "기능을 폐기(deprecate)하는 올바른 절차와 DeprecationWarning이 기본적으로 안 보이는 이유는?",
   "① 대체 API를 먼저 제공 ② DeprecationWarning을 stacklevel=2로 발생시켜 호출자 위치를 가리키게 함(3.13부터 @warnings.deprecated, PEP 702) ③ 문서·변경 이력에 제거 예정 버전을 명시 ④ 유예 기간 후 메이저 버전에서 제거. CPython 정책(PEP 387)은 최소 2개 마이너 버전·2년 이상, 가능하면 5년을 권한다. DeprecationWarning은 최종 사용자를 괴롭히지 않도록 __main__에서 발생한 것만 기본 표시된다(PEP 565, 3.7). 개발자는 -W error나 -X dev, pytest로 본다."
  ],
  [
   "모듈 수준 이름(상수·함수)을 폐기할 때 모듈 __getattr__(PEP 562)을 쓰는 방법은?",
   "3.7부터 모듈에 def __getattr__(name)을 정의하면 모듈에 없는 이름을 조회할 때 호출된다. 옛 이름을 모듈 전역에서 지우고 __getattr__에서 그 이름이면 DeprecationWarning을 낸 뒤 새 객체를 돌려주면, 기존 import 코드는 동작하면서 경고만 받는다. 다른 이름은 AttributeError를 내야 한다."
  ],
  [
   "함수가 여러 값을 반환할 때 튜플 대신 이름 있는 객체를 권하는 이유는?",
   "튜플은 위치로 의미가 정해져 나중에 필드를 추가하면 언패킹하는 모든 호출부가 깨진다. dataclass나 NamedTuple 같은 이름 있는 결과 객체는 필드를 추가해도 기존 속성 접근 코드가 그대로 동작하고, 의미가 이름으로 드러난다. 같은 원리로 \"입력은 추상 타입(Iterable·Mapping)으로 넓게, 출력은 구체 타입으로\"가 확장에 유리하다."
  ]
 ],
 "notes": "## 1. 패키지 구조: src 레이아웃\n- 평면 레이아웃(저장소 루트에 패키지)은 루트에서 테스트를 돌리면 현재 디렉터리가 sys.path에 들어가 **설치하지 않은 소스**가 임포트된다. 패키징 누락이 테스트에서 드러나지 않는다.\n- src 레이아웃은 설치해야만 임포트되므로 테스트가 실제 배포본을 검증한다. 하위 모듈 중 비공개 구현은 _internal이나 _impl처럼 밑줄 모듈로 둔다.\n\n~~~text\nmyproj/\n  pyproject.toml\n  src/\n    mylib/\n      __init__.py      # 공개 이름만 재수출, __all__ 정의\n      py.typed         # 타입 정보 배포(PEP 561)\n      _impl.py         # 비공개 구현\n      errors.py        # 공개 예외 계층\n  tests/\n~~~\n\n## 2. 공개/비공개 경계\n| 수단 | 효과 | 강제성 |\n|---|---|---|\n| _name 접두사 | 비공개 관례, star import에서 제외 | 없음(관례) |\n| __all__ | star import 목록, 문서·검사기가 공개 API로 인식 | star import에만 |\n| _internal 하위 모듈 | 구현 파일 전체를 비공개로 표시 | 없음(관례) |\n| __name 맹글링 | _Class__name으로 바뀌어 하위 클래스와 충돌 방지 | 약함, 보안 아님 |\n| 모듈 __getattr__ | 없는 이름 조회 가로채기(폐기·지연 로딩) | PEP 562, 3.7 |\n- 패키지 __init__.py에서 from ._impl import Client as Client처럼 명시적으로 재수출하면, 엄격 모드 검사기(mypy의 implicit_reexport 끔)도 공개 이름으로 인식한다.\n\n~~~python\nimport os, sys, tempfile, warnings\n\nroot = tempfile.mkdtemp()\nos.makedirs(os.path.join(root, \"mylib\"))\nwith open(os.path.join(root, \"mylib\", \"__init__.py\"), \"w\") as f:\n    f.write('''\nimport warnings\n__all__ = [\"connect\"]\ndef connect(): return \"ok\"\ndef helper(): return \"public-ish\"\ndef _secret(): return \"private\"\ndef __getattr__(name):            # PEP 562: 폐기된 모듈 이름\n    if name == \"OLD_TIMEOUT\":\n        warnings.warn(\"OLD_TIMEOUT is deprecated; use connect(timeout=...)\",\n                      DeprecationWarning, stacklevel=2)\n        return 30\n    raise AttributeError(f\"module {__name__!r} has no attribute {name!r}\")\n''')\nsys.path.insert(0, root)\n\nns = {}\nexec(\"from mylib import *\", ns)\nprint(sorted(k for k in ns if not k.startswith(\"__\")))   # → ['connect']  (__all__만)\nimport mylib\nprint(mylib.helper(), mylib._secret())                    # → public-ish private  (막지는 않음)\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter(\"always\")\n    print(mylib.OLD_TIMEOUT)                              # → 30\nprint(w[0].category.__name__, w[0].message)\n# → DeprecationWarning OLD_TIMEOUT is deprecated; use connect(timeout=...)\n~~~\n\n## 3. 안정적 API 설계 원칙\n| 원칙 | 기법 | 이유 |\n|---|---|---|\n| 확장 여지 확보 | 선택 인자는 키워드 전용(* 뒤, PEP 3102) | 순서 변경·추가가 기존 호출을 깨지 않음 |\n| 이름 자유 | 핵심 인자는 위치 전용(/ 앞, PEP 570, 3.8) | 매개변수 이름 변경이 호환성 문제가 안 됨 |\n| 결과 확장 | 튜플 대신 dataclass·NamedTuple 반환 | 필드 추가해도 호출부 유지 |\n| 넓게 받고 좁게 준다 | 입력은 Iterable·Mapping, 출력은 list·dict | 호출자 자유도와 명확성 |\n| 불리언 플래그 지양 | mode=\"fast\" 같은 Literal 또는 별도 함수 | 호출부 가독성, 조합 폭발 방지 |\n| 예외도 API | 공개 예외 계층, 내부 예외는 번역 | 호출자가 안정적으로 잡을 수 있게 |\n| \"값 없음\" 구분 | None이 유효 값이면 sentinel 객체 | 미지정과 None을 구분 |\n\n~~~python\ndef fetch(url, /, *, timeout=10.0, retries=0):\n    return f\"{url} t={timeout} r={retries}\"\n\nprint(fetch(\"a\", timeout=3))          # → a t=3 r=0\nfor call in (lambda: fetch(\"a\", 3), lambda: fetch(url=\"a\")):\n    try:\n        call()\n    except TypeError as e:\n        print(\"TypeError:\", e)\n# → TypeError: fetch() takes 1 positional argument but 2 were given\n# → TypeError: fetch() got some positional-only arguments passed as keyword arguments: 'url'\n~~~\n- 위 시그니처라면 이후 버전에서 url을 target으로 이름을 바꾸거나 timeout 앞에 새 키워드 인자를 넣어도 기존 호출은 깨지지 않는다.\n\n## 4. 하위 호환과 폐기 절차\n- **절차**: ① 대체 API 제공 ② 옛 API에서 DeprecationWarning 발생(stacklevel=2로 호출자 위치 표시) ③ 문서에 제거 예정 버전 명시 ④ 유예 후 메이저 버전에서 제거.\n- **CPython 자체 정책(PEP 387)**: 경고가 최소 2개 마이너 버전에 걸쳐 나와야 하고 2년 이상, 가능하면 5년 유지. 경고 없이 문서로만 권장 중단을 알리는 **소프트 폐기**도 있다(예: 3.15에서 re.match 소프트 폐기, 새 re.prefixmatch).\n- **경고 가시성**: DeprecationWarning은 __main__ 모듈에서 직접 발생한 것만 기본 표시된다(PEP 565, 3.7). 라이브러리 사용자는 pytest(기본 표시)나 -W error::DeprecationWarning, -X dev로 본다. 최종 사용자 대상 경고는 FutureWarning을 쓴다.\n- **warnings.deprecated(3.13, PEP 702)**: 데코레이터 하나로 호출·인스턴스화 시 런타임 경고를 내고, 정적 검사기도 사용처를 표시한다. 3.12 이하는 typing_extensions.deprecated.\n\n~~~python\nimport warnings\n\n@warnings.deprecated(\"Use parse() instead\")\ndef old_parse(s): return s.split(\",\")\n\ndef parse(s): return [x.strip() for x in s.split(\",\")]\n\nprint(old_parse.__deprecated__)                  # → Use parse() instead\nwith warnings.catch_warnings(record=True) as w:\n    warnings.simplefilter(\"always\")\n    old_parse(\"a,b\")\nprint(w[0].category.__name__, w[0].message)      # → DeprecationWarning Use parse() instead\ntry:\n    with warnings.catch_warnings():\n        warnings.simplefilter(\"error\", DeprecationWarning)   # CI에서 경고를 오류로\n        old_parse(\"a\")\nexcept DeprecationWarning as e:\n    print(\"CI 실패:\", e)                          # → CI 실패: Use parse() instead\n~~~\n\n## 5. 버전 정책과의 연결\n- **SemVer**(MAJOR.MINOR.PATCH): 호환 깨짐=MAJOR, 기능 추가=MINOR, 버그 수정=PATCH. 공개 API의 정의(__all__, 문서)가 있어야 \"깨짐\"을 판정할 수 있다.\n- **CalVer**(연도 기반)는 시간 기반 릴리스에 쓰인다(pip 등). 버전 문자열 문법 자체는 PEP 440이 정한다. 파이썬 자체는 연 1회 릴리스(PEP 602)라 의존 라이브러리는 지원 기간을 그에 맞춘다.\n\n## 6. 버전별 변화·최신 동향\n- 3.7 모듈 __getattr__(PEP 562)과 DeprecationWarning 표시 규칙(PEP 565), 3.8 위치 전용 인자(PEP 570), 3.13 warnings.deprecated(PEP 702).\n- 3.15: sentinel 내장 타입(PEP 661)으로 \"인자 미지정\" 표식을 표준화. 복사해도 정체성이 유지되고, 모듈과 이름으로 임포트 가능하면 피클도 된다.\n\n~~~python\n# Python 3.15\nimport copy\n\nMISSING = sentinel(\"MISSING\")               # PEP 661 내장 sentinel\n\ndef update(value=MISSING):\n    if value is MISSING:\n        return \"미지정\"\n    return f\"설정: {value!r}\"\n\nprint(update(), update(None))                # → 미지정 설정: None\nprint(repr(MISSING), copy.deepcopy(MISSING) is MISSING)   # → MISSING True\n~~~\n\n> 기술사 포인트: 하위 호환은 \"무엇이 공개 API인가\"를 먼저 정의해야 판정할 수 있다. __all__·밑줄 관례·src 레이아웃으로 경계를 세우고, 키워드·위치 전용 인자로 확장 여지를 만들고, PEP 387·702에 따른 폐기 절차와 SemVer를 연결해 서술한다.",
 "sum": "API 설계는 공개 경계(src 레이아웃, __all__, 밑줄 관례, _internal)를 먼저 정하고, 키워드 전용·위치 전용 인자, 이름 있는 결과 객체, 넓게 받고 좁게 주기로 확장 여지를 만든다. 폐기는 대체 API 제공 → DeprecationWarning(3.13 warnings.deprecated) → 유예(PEP 387: 2개 버전·2년 이상) → 메이저 버전 제거 순으로 하고 SemVer로 알린다.",
 "essay": {
  "q": "파이썬 라이브러리 API 설계와 하위 호환에 대하여 가. 공개/비공개 경계 표현 수단 나. 확장성을 위한 시그니처 설계 원칙 다. 폐기(deprecation) 절차와 경고 체계 라. 버전 정책과의 연계를 설명하시오.",
  "intro": "라이브러리의 가치는 사용자가 업그레이드해도 코드가 깨지지 않는 데서 나오므로, 공개 API의 경계와 변경 규칙을 명시적으로 설계해야 한다.",
  "body": [
   "경계: src 레이아웃(설치본 테스트), __all__, 밑줄 접두사, _internal 모듈, 명시적 재수출, py.typed",
   "시그니처: 키워드 전용(PEP 3102)·위치 전용(PEP 570), dataclass 결과, 추상 타입 입력·구체 타입 출력, 불리언 플래그 지양, sentinel",
   "폐기: DeprecationWarning stacklevel=2, warnings.deprecated(PEP 702, 3.13), 모듈 __getattr__(PEP 562), PEP 565 표시 규칙, PEP 387 유예 기간, 소프트 폐기",
   "버전: SemVer로 호환 깨짐을 MAJOR에 반영, PEP 440 버전 문법, CI에서 경고를 오류로 처리"
  ],
  "concl": "하위 호환은 우연이 아니라 경계 정의·확장 가능한 시그니처·예측 가능한 폐기 절차라는 세 가지 장치로 설계되는 품질 속성이다.",
  "kw": [
   "src 레이아웃",
   "__all__",
   "키워드 전용",
   "위치 전용",
   "DeprecationWarning",
   "PEP 702",
   "PEP 387",
   "SemVer",
   "__getattr__"
  ]
 },
 "rel": [
  "eg-packaging",
  "eg-release",
  "lc-func"
 ]
},
{
 "id": "eg-errors-logging",
 "s": "eg",
 "area": "설계",
 "title": "오류 처리 설계와 로깅",
 "kw": [
  "예외 계층",
  "raise from",
  "실패 빨리",
  "Logger 계층",
  "propagate",
  "NullHandler",
  "구조적 로깅",
  "OpenTelemetry"
 ],
 "cues": [
  [
   "라이브러리의 사용자 정의 예외 계층은 어떻게 설계하는가?",
   "① 라이브러리 루트 예외 하나(class MyLibError(Exception))를 두어 호출자가 한 번에 잡을 수 있게 한다 ② 의미별 하위 예외(ConfigError, NotFoundError)를 둔다 ③ 필요하면 내장 예외와 다중 상속(class NotFoundError(MyLibError, LookupError))해 기존 코드도 잡게 한다 ④ 저수준 예외(OSError, KeyError)는 경계에서 도메인 예외로 번역하되 raise ... from e로 원인을 보존한다."
  ],
  [
   "raise X from e와 raise X from None, 그리고 그냥 except 안에서 raise X의 차이는?",
   "from e는 __cause__에 원인을 명시해 트레이스백에 \"The above exception was the direct cause\"로 연결한다(PEP 3134). except 블록 안에서 그냥 raise X 하면 __context__에 암묵적으로 연결되어 \"During handling ... another exception occurred\"로 표시되어 처리 중 버그처럼 보인다. from None은 __suppress_context__를 켜서 원인을 숨긴다(내부 구현 노출을 막을 때)."
  ],
  [
   "예외는 어디서 잡고 어디서 두어야(전파) 하는가?",
   "복구 방법을 아는 곳(재시도, 기본값 대체)과 시스템 경계(HTTP 핸들러, 작업 큐 루프, CLI main)에서만 잡는다. 그 사이 계층은 잡지 않고 전파하거나, 의미를 더해 번역(raise from)하거나 add_note(PEP 678, 3.11)로 맥락만 덧붙인다. 잡고 로그만 찍고 계속 진행하면 잘못된 상태로 실행이 이어지므로, 경계가 아니면 로그 후 다시 올린다."
  ],
  [
   "logging에서 메시지가 Logger에서 출력되기까지의 흐름과 propagate의 함정은?",
   "① logger의 유효 레벨(isEnabledFor) 검사 ② LogRecord 생성 ③ logger의 Filter ④ 자신의 Handler들(각 핸들러의 레벨·필터) ⑤ propagate=True면 부모 logger의 Handler로 전달, root까지 ⑥ 어디에도 핸들러가 없으면 lastResort(WARNING 이상, stderr). 함정: 전파 시 부모 logger의 레벨은 다시 검사하지 않고 부모 핸들러의 레벨만 본다. 자식과 root에 둘 다 핸들러를 달면 같은 메시지가 두 번 찍힌다."
  ],
  [
   "라이브러리는 왜 NullHandler만 붙이고 basicConfig를 호출하면 안 되나?",
   "로깅 출력 방식(대상, 형식, 레벨)은 애플리케이션의 결정이다. 라이브러리가 basicConfig나 핸들러를 설정하면 앱의 설정과 충돌하고 중복 출력이 생긴다. 라이브러리는 logging.getLogger(__name__)으로 이름 계층을 만들고, 최상위 패키지 logger에 NullHandler만 붙여 핸들러가 없을 때의 lastResort 출력을 막는다. 설정은 앱의 main에서 dictConfig로 한 번만 한다."
  ],
  [
   "구조적 로깅이란 무엇이며 OpenTelemetry와 어떻게 연결되나?",
   "사람이 읽는 문장 대신 JSON 같은 키·값 이벤트로 로그를 남겨 필드 단위로 검색·집계하는 방식이다. request_id·user_id 같은 맥락은 contextvars와 Filter로 모든 레코드에 자동 주입한다. OpenTelemetry는 트레이스·메트릭·로그 세 신호를 공통 모델과 OTLP 프로토콜로 수집하는 표준이며, 로그에 trace_id·span_id를 넣으면 한 요청의 로그와 분산 트레이스를 상관 분석할 수 있다. 비밀번호·토큰 같은 민감정보는 필드 허용 목록과 마스킹 필터로 막는다."
  ]
 ],
 "notes": "## 1. 예외 설계\n- **계층**: 루트 예외 하나 + 의미별 하위 예외. 내장 예외와 다중 상속하면 기존 except LookupError 코드도 동작한다.\n- **번역과 원인 보존**: 저수준 예외를 도메인 예외로 바꿀 때 raise ... from e로 __cause__를 남긴다(PEP 3134). from None은 원인을 숨긴다(__suppress_context__).\n- **맥락 덧붙이기**: e.add_note(...)(PEP 678, 3.11)로 예외 종류를 바꾸지 않고 정보를 추가한다. 동시 작업의 여러 실패는 ExceptionGroup과 except*(PEP 654, 3.11)로 묶는다(asyncio.TaskGroup).\n- **실패 빨리**: 경계에서 입력을 검증하고 잘못된 상태로 진행하지 않는다. assert는 -O에서 제거되므로 입력 검증에 쓰지 않는다.\n\n| 안티패턴 | 문제 | 개선 |\n|---|---|---|\n| except Exception: pass | 오류를 삼켜 잘못된 상태로 진행 | 구체 예외만, 또는 로그 후 재발생 |\n| 모든 계층에서 잡고 로그 | 같은 오류가 여러 번 기록 | 경계 한 곳에서만 기록 |\n| except 안에서 그냥 raise 새예외 | 처리 중 버그처럼 보이는 트레이스백 | raise New(...) from e |\n| 문자열 메시지로 오류 종류 구분 | 메시지 변경이 호환성 깨짐 | 예외 클래스·속성으로 구분 |\n\n~~~python\nimport traceback\n\nclass StoreError(Exception): ...          # 라이브러리 루트 예외\nclass NotFoundError(StoreError, LookupError): ...\n\ndef load(key, db):\n    try:\n        return db[key]\n    except KeyError as e:\n        err = NotFoundError(f\"no record {key!r}\")\n        err.add_note(\"db=users, replica=2\")          # PEP 678 맥락 정보\n        raise err from e                             # 원인 보존\n\ntry:\n    load(\"u9\", {})\nexcept LookupError as e:                             # 내장 계층으로도 잡힘\n    print(type(e).__name__, \"| cause:\", repr(e.__cause__), \"| notes:\", e.__notes__)\n    text = \"\".join(traceback.format_exception(e))\n    print(\"direct cause\" in text, \"db=users\" in text)\n# → NotFoundError | cause: KeyError('u9') | notes: ['db=users, replica=2']\n# → True True\n~~~\n\n## 2. logging의 구조\n| 구성 요소 | 역할 | 핵심 |\n|---|---|---|\n| Logger | 기록 API, 점(.)으로 이름 계층 | getLogger(__name__), 유효 레벨은 위로 상속 |\n| Handler | 출력 대상(Stream, File, Rotating, Queue, HTTP) | 자체 레벨·필터 보유 |\n| Formatter | LogRecord → 문자열 | %(asctime)s, %(name)s, 사용자 정의 JSON |\n| Filter | 레코드 통과 여부 결정, 필드 주입·변형 | Logger·Handler 양쪽에 부착 |\n- **흐름**: 유효 레벨 검사 → LogRecord 생성 → logger 필터 → 자기 핸들러 → propagate=True면 부모 핸들러 … root. 핸들러가 전혀 없으면 lastResort가 WARNING 이상을 stderr로.\n- **함정**: 전파될 때 부모 logger의 **레벨은 검사하지 않는다**(부모 핸들러의 레벨만). 자식과 root에 모두 핸들러를 달면 중복 출력된다.\n- **지연 포맷팅**: logger.debug(\"user=%s\", user)는 레벨 통과 시에만 문자열을 합친다(f-string은 항상 평가). except 안에서는 logger.exception으로 트레이스백까지 남긴다.\n\n~~~python\nimport io, logging\n\ndef handler(stream, level=logging.NOTSET):\n    h = logging.StreamHandler(stream); h.setLevel(level)\n    h.setFormatter(logging.Formatter(\"%(name)s:%(levelname)s:%(message)s\"))\n    return h\n\napp_out, db_out = io.StringIO(), io.StringIO()\napp = logging.getLogger(\"app\"); app.setLevel(logging.ERROR)     # 부모 레벨은 ERROR\napp.addHandler(handler(app_out))\ndb = logging.getLogger(\"app.db\"); db.setLevel(logging.DEBUG)\ndb.addHandler(handler(db_out, logging.INFO))\n\ndb.debug(\"pool size=%d\", 5)          # db 핸들러(INFO)에서 걸러짐, 부모 핸들러(NOTSET)로는 전파\ndb.info(\"connected\")\nprint(db_out.getvalue().splitlines())    # → ['app.db:INFO:connected']\nprint(app_out.getvalue().splitlines())\n# → ['app.db:DEBUG:pool size=5', 'app.db:INFO:connected']  부모 레벨 ERROR는 무시됨\n~~~\n\n## 3. 라이브러리와 애플리케이션의 역할 분리\n- **라이브러리**: getLogger(__name__)으로 기록만 하고 최상위 logger에 NullHandler만 붙인다. basicConfig는 앱의 결정을 침범한다.\n- **애플리케이션**: main에서 logging.config.dictConfig로 한 번 설정. 3.12부터 dictConfig가 QueueHandler·QueueListener 구성을 지원하고, getHandlerByName으로 설정된 핸들러를 찾을 수 있다.\n- print와 달리 레벨 필터링, 출력 대상 교체, 시각·모듈명 자동 부착, 라이브러리별 음소거가 된다.\n\n~~~python\nimport contextlib, io, logging\n\nlib = logging.getLogger(\"mylib\")\nerr = io.StringIO()\nwith contextlib.redirect_stderr(err):\n    lib.warning(\"no handler configured\")       # lastResort가 stderr로\n    lib.info(\"dropped\")                        # WARNING 미만은 버림\nprint(repr(err.getvalue()))                    # → 'no handler configured\\n'\n\nlib.addHandler(logging.NullHandler())          # 라이브러리 관례\nerr = io.StringIO()\nwith contextlib.redirect_stderr(err):\n    lib.warning(\"silenced\")\nprint(repr(err.getvalue()))                    # → ''\n~~~\n\n## 4. 구조적 로깅, 마스킹, 관측성\n- **구조적 로깅**: 한 줄 = 한 JSON 이벤트. extra= 인자나 Filter로 필드를 붙이고, 요청 범위 맥락(request_id)은 contextvars로 스레드·asyncio 작업마다 분리해 주입한다.\n- **민감정보**: 근본 대책은 비밀을 로그에 넘기지 않는 것(필드 허용 목록), 보조 대책은 Filter 마스킹.\n- **성능**: 핸들러 I/O(네트워크 전송)가 요청 경로를 막지 않게 QueueHandler로 넘기고 QueueListener 스레드가 실제 출력한다.\n- **OpenTelemetry**: 트레이스·메트릭·로그 세 신호를 공통 모델과 OTLP로 수집하는 CNCF 표준. 로그에 trace_id·span_id를 넣어 분산 트레이스와 상관 분석한다.\n\n~~~python\nimport contextvars, io, json, logging, re\n\nrequest_id = contextvars.ContextVar(\"request_id\", default=\"-\")\nSECRET = re.compile(r\"(token|password)=\\S+\")\n\nclass ContextAndMask(logging.Filter):\n    def filter(self, record):\n        record.request_id = request_id.get()                        # 맥락 주입\n        record.msg = SECRET.sub(r\"\\1=***\", record.getMessage())     # 마스킹\n        record.args = ()\n        return True\n\nclass JsonFormatter(logging.Formatter):\n    def format(self, record):\n        return json.dumps({\"level\": record.levelname, \"logger\": record.name,\n                           \"msg\": record.getMessage(), \"request_id\": record.request_id,\n                           **getattr(record, \"fields\", {})}, ensure_ascii=False)\n\nout = io.StringIO()\nh = logging.StreamHandler(out); h.addFilter(ContextAndMask()); h.setFormatter(JsonFormatter())\nlog = logging.getLogger(\"svc\"); log.addHandler(h); log.setLevel(logging.INFO); log.propagate = False\n\nrequest_id.set(\"req-42\")\nlog.info(\"login ok token=%s\", \"abc123\", extra={\"fields\": {\"user\": \"kim\"}})\nevent = json.loads(out.getvalue())\nprint(event)\n# → {'level': 'INFO', 'logger': 'svc', 'msg': 'login ok token=***', 'request_id': 'req-42', 'user': 'kim'}\nassert \"abc123\" not in out.getvalue()\n~~~\n\n## 5. 버전별 변화·최신 동향\n- 3.11 PEP 654·678·비용 없는 예외, 3.12 dictConfig 큐 핸들러·getHandlerByName, 3.14 괄호 없는 except(PEP 758)·finally 탈출 경고(PEP 765)·QueueListener 컨텍스트 매니저, 3.15 lazy import 실패 시 트레이스백에 원래 import 위치 표시(PEP 810).\n\n> 기술사 포인트: 오류 처리는 \"어디서 잡고 어디서 둘 것인가\"라는 경계 설계이고, 로깅은 Logger 계층·Handler·propagate라는 라우팅 구조다. 라이브러리 NullHandler 원칙, raise from에 의한 원인 보존, 구조적 로깅과 OpenTelemetry 상관을 엮어 관측성 체계로 서술한다.",
 "sum": "예외는 루트 예외와 의미별 하위 계층으로 설계하고, 복구 가능한 곳과 시스템 경계에서만 잡으며, 번역할 때 raise from으로 원인을 보존한다. logging은 Logger 이름 계층·Handler·Formatter·Filter와 propagate로 라우팅되며, 라이브러리는 NullHandler만 붙이고 앱이 dictConfig로 설정한다. 구조적 JSON 로깅·맥락 주입·마스킹·trace_id 상관으로 관측성을 확보한다.",
 "essay": {
  "q": "파이썬 애플리케이션의 오류 처리와 로깅 설계에 대하여 가. 사용자 정의 예외 계층과 예외 번역 원칙 나. logging 모듈의 구조와 메시지 전파 흐름 다. 라이브러리와 애플리케이션의 로깅 책임 분리 라. 구조적 로깅과 관측성(OpenTelemetry) 연계 및 민감정보 보호를 설명하시오.",
  "intro": "운영 중 장애는 피할 수 없으므로, 오류를 정확한 경계에서 처리하고 원인과 맥락을 추적 가능한 형태로 남기는 설계가 서비스 신뢰성을 좌우한다.",
  "body": [
   "예외 계층: 루트 예외, 의미별 하위, 내장 예외 다중 상속, raise from(__cause__)·from None, add_note(PEP 678), ExceptionGroup(PEP 654), 실패 빨리",
   "logging 구조: Logger 계층·Handler·Formatter·Filter·LogRecord, 유효 레벨, propagate(부모 레벨 미검사), lastResort, 지연 포맷팅",
   "책임 분리: 라이브러리는 getLogger(__name__)·NullHandler, 앱은 dictConfig 한 번, QueueHandler로 I/O 분리",
   "관측성: JSON 구조적 로깅, contextvars 맥락 주입, 마스킹 필터·필드 허용 목록, OpenTelemetry 3신호·trace_id 상관"
  ],
  "concl": "오류 처리와 로깅은 개별 코드 습관이 아니라 경계·라우팅·맥락을 설계하는 관측성 아키텍처의 일부로 다뤄야 한다.",
  "kw": [
   "예외 계층",
   "raise from",
   "__cause__",
   "add_note",
   "propagate",
   "NullHandler",
   "dictConfig",
   "구조적 로깅",
   "OpenTelemetry"
  ]
 },
 "rel": [
  "lc-exception",
  "eg-api",
  "eg-security"
 ]
}
);
