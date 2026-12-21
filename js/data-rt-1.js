/* 파이썬 코딩 코넬 노트 데이터 (rt1) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "rt-cpython",
 "s": "rt",
 "area": "인터프리터 내부",
 "title": "CPython 실행 모델",
 "kw": [
  "PEG 파서",
  "AST",
  "심볼 테이블",
  "코드 객체",
  "바이트코드",
  "평가 루프(ceval)",
  "프레임",
  ".pyc"
 ],
 "cues": [
  [
   "CPython이 소스 코드를 실행하기까지 거치는 단계를 순서대로 말하면?",
   "① 토큰화(tokenizer, 들여쓰기는 INDENT/DEDENT 토큰) ② PEG 파서가 AST 생성(PEP 617, 3.9) ③ 심볼 테이블로 변수의 스코프(지역·전역·자유·셀) 판정 ④ 컴파일러가 코드 객체(바이트코드+상수+이름 표) 생성, 이때 상수 폴딩 등 최적화 ⑤ ceval.c 평가 루프가 프레임 단위로 바이트코드를 해석 실행."
  ],
  [
   "파이썬은 인터프리터 언어인가, 컴파일 언어인가?",
   "언어가 아니라 구현의 성질이다. CPython은 소스를 바이트코드로 \"컴파일\"한 뒤 스택 기반 가상 머신이 \"해석\"하는 2단계 구조다. 기계어로 번역하는 JIT은 3.13부터 실험적으로만 있고 기본 비활성이므로, 실행 단계는 인터프리터라고 보는 것이 정확하다."
  ],
  [
   "CPython 가상 머신이 스택 기반이라는 것은 무슨 뜻이며 장단점은?",
   "피연산자를 값 스택에 push하고 연산 명령(BINARY_OP 등)이 스택에서 pop해 결과를 다시 push한다. 명령에 레지스터 번호가 없어 바이트코드가 작고 컴파일러가 단순하지만, 같은 계산에 명령 수가 많아져 디스패치 비용이 커진다. 3.11 이후 특수화·슈퍼 명령(LOAD_FAST_LOAD_FAST 등)으로 이 비용을 줄였다."
  ],
  [
   ".pyc 파일의 구조와 무효화 방식은?",
   "__pycache__/모듈.cpython-313.pyc(PEP 3147) 형식이며 16바이트 헤더(매직 넘버 4B + 플래그 4B + 소스 mtime 4B + 소스 크기 4B) 뒤에 marshal로 직렬화한 코드 객체가 온다. 기본은 mtime·크기 비교로 무효화하고, PEP 552(3.7)의 해시 기반 pyc는 소스 해시로 검증해 재현 가능한 빌드에 쓴다. 매직 넘버가 버전마다 달라 다른 버전의 pyc는 재사용되지 않는다."
  ],
  [
   "UnboundLocalError가 \"실행 시점\"이 아니라 \"컴파일 시점\" 판정 때문에 생기는 이유는?",
   "심볼 테이블 단계에서 함수 본문 어디든 대입이 있는 이름은 그 함수의 지역 변수로 확정되고, 컴파일러는 LOAD_FAST를 낸다. 그래서 대입 전에 읽으면 전역에 같은 이름이 있어도 찾지 않고 UnboundLocalError가 난다. 이름 해석 규칙이 실행 흐름이 아니라 정적 분석으로 정해진다는 증거다."
  ],
  [
   "CPython·PyPy·MicroPython·GraalPy를 한 문장씩 비교하면?",
   "CPython: C로 쓴 참조 구현, 참조 카운팅, C 확장 생태계 최강. PyPy: RPython 메타 트레이싱 JIT으로 순수 파이썬 루프가 빠르지만 C 확장은 cpyext 에뮬레이션이라 느릴 수 있음. MicroPython: 마이크로컨트롤러용 경량 구현(언어 부분집합). GraalPy: GraalVM(Truffle) 위 구현으로 JVM 언어와 상호 운용."
  ]
 ],
 "notes": "## 1. 개념\n- CPython은 C로 작성된 파이썬 **참조 구현**이다. \"인터프리터\"라고 부르지만 내부는 **컴파일(소스→바이트코드) + 해석(가상 머신)**의 2단계다.\n- 언어 사양(Language Reference)과 구현을 구분해야 한다. 바이트코드 명령 집합, .pyc 형식, 평가 루프는 **CPython 구현 세부(언어 사양 아님)**이며 마이너 버전마다 바뀐다. dis 출력이 3.13과 3.14에서 다른 것이 그 예다.\n\n## 2. 실행 파이프라인\n| 단계 | 산출물 | 구현·도구 | 설계 포인트 |\n|---|---|---|---|\n| 토큰화 | 토큰 스트림 | tokenizer, tokenize 모듈 | 들여쓰기를 INDENT/DEDENT 토큰으로 변환 |\n| 파싱 | AST | PEG 파서(PEP 617, 3.9 도입, 3.10에 LL(1) 구 파서 제거) | 백트래킹·메모이제이션으로 match 같은 소프트 키워드 가능 |\n| 심볼 테이블 | 스코프 정보 | symtable 모듈 | 지역·전역·자유·셀 변수 판정 |\n| 컴파일 | 코드 객체 | compile(), 상수 폴딩·피프홀 | co_code, co_consts, co_names, co_varnames |\n| 실행 | 결과 | ceval.c 평가 루프 | 스택 기반 VM, 프레임 단위 |\n\n~~~python\nimport ast, dis, io, tokenize\nsrc = \"y = x * 2 + 1\\n\"\ntoks = [tokenize.tok_name[t.type] for t in tokenize.generate_tokens(io.StringIO(src).readline)]\nprint(toks)  # → ['NAME', 'OP', 'NAME', 'OP', 'NUMBER', 'OP', 'NUMBER', 'NEWLINE', 'ENDMARKER']\ntree = ast.parse(src)\nprint(type(tree.body[0].value).__name__)  # → BinOp\ncode = compile(tree, \"<demo>\", \"exec\")\nprint(code.co_names, code.co_consts)  # → ('x', 'y') (2, 1, None)\nns = {\"x\": 20}\nexec(code, ns)\nprint(ns[\"y\"])  # → 41\n# 상수 폴딩: 24*60*60은 컴파일 시점에 계산되어 상수로 저장\nprint(compile(\"DAY = 24 * 60 * 60\", \"<c>\", \"exec\").co_consts)  # → (86400, None)\n~~~\n\n## 3. 스택 기반 가상 머신과 프레임\n- 평가 루프는 명령을 하나씩 꺼내 디스패치한다(computed goto, 3.14부터 선택적 꼬리 호출 방식). 피연산자는 프레임의 **값 스택**에 쌓인다.\n- 함수 호출마다 **프레임**(지역 변수 배열, 값 스택, 현재 명령 위치, 전역/내장 참조)이 생긴다. 3.11부터 내부 프레임(_PyInterpreterFrame)은 C 스택처럼 연속 메모리에 두고, 파이썬 프레임 객체는 sys._getframe()이나 트레이스백이 요구할 때만 **지연 생성**한다.\n- 지역 변수는 이름이 아니라 **배열 인덱스**(LOAD_FAST)로 접근하므로 전역(dict 조회)보다 빠르다.\n\n~~~python\nimport dis, sys\n\ndef area(w, h):\n    s = w * h\n    return s\n\nops = [(i.opname, i.argrepr) for i in dis.get_instructions(area)]\nprint(ops[-3:])  # 마지막 명령들(버전마다 다름). 예: [('STORE_FAST', 's'), ('LOAD_FAST', 's'), ('RETURN_VALUE', '')]\nc = area.__code__\nprint(c.co_varnames, c.co_argcount, c.co_stacksize)  # → ('w', 'h', 's') 2 2\n\ndef outer():\n    return inner()\n\ndef inner():\n    f = sys._getframe()\n    return [f.f_code.co_name, f.f_back.f_code.co_name]\n\nprint(outer())  # → ['inner', 'outer']\n~~~\n\n## 4. .pyc와 __pycache__\n- 임포트 시 소스를 컴파일한 코드 객체를 marshal로 직렬화해 __pycache__/이름.cpython-XY.pyc에 캐시한다(PEP 3147, 3.2). 스크립트로 직접 실행한 파일은 캐시하지 않는다.\n- 헤더 16바이트: 매직 넘버(버전별) + 플래그 + 소스 mtime + 소스 크기. 플래그 비트로 해시 기반 pyc(PEP 552, 3.7)를 표시한다.\n- pyc는 **시작 속도**만 줄일 뿐 실행 속도는 같다. 배포 이미지에서는 python -m compileall로 미리 만들어 두면 첫 실행 지연과 쓰기 권한 문제를 피한다.\n\n~~~python\nimport importlib.util, marshal, os, py_compile, struct, tempfile\nd = tempfile.mkdtemp()\nsrc = os.path.join(d, \"mod.py\")\nwith open(src, \"w\", encoding=\"utf-8\") as f:\n    f.write(\"print('pyc에서 실행됨', 6 * 7)\\n\")\npyc = py_compile.compile(src, cfile=os.path.join(d, \"mod.pyc\"))\ndata = open(pyc, \"rb\").read()\nmagic, flags, mtime, size = data[:4], *struct.unpack(\"<3I\", data[4:16])\nprint(magic == importlib.util.MAGIC_NUMBER, flags, size)  # → True 0 36   (flags 0 = 타임스탬프 기반, size = 소스 바이트 수)\ncode = marshal.loads(data[16:])\nexec(code)  # → pyc에서 실행됨 42\n~~~\n\n## 5. 구현체 비교\n| 구현 | 실행 방식 | 메모리 관리 | 강점·약점 |\n|---|---|---|---|\n| CPython | 바이트코드 인터프리터(+실험적 JIT) | 참조 카운팅 + 순환 GC | C 확장 생태계, 표준 |\n| PyPy | RPython 메타 트레이싱 JIT | 추적 GC | 순수 파이썬 루프 고속, C 확장(cpyext)은 느릴 수 있음 |\n| MicroPython | 경량 VM | 단순 GC | 마이크로컨트롤러, 언어 부분집합 |\n| GraalPy | GraalVM Truffle JIT | JVM GC | JVM 언어와 상호 운용, 워밍업 비용 |\n\n## 6. 버전별 변화·최신 동향\n- 3.9 PEG 파서(PEP 617), 3.11 지연 프레임·적응형 특수화(PEP 659), 3.12 sys.monitoring(PEP 669) 저비용 모니터링, 3.13 frame.f_locals 쓰기 반영 프록시(PEP 667)·실험적 JIT(PEP 744).\n- 3.14: 꼬리 호출 인터프리터(opt-in), dis의 --show-positions·--specialized 옵션, 빌린 참조 명령(LOAD_FAST_BORROW, 이 컨테이너 dis 출력에서 확인).\n- 3.15: __cached__ 속성을 임포트 시스템이 더 이상 설정하지 않음(__spec__.cached 사용), FrameLocalsProxyType을 types에 공개.\n\n> 기술사 포인트: \"인터프리터 언어\"라고 단정하지 말고 토큰→AST→심볼 테이블→코드 객체→평가 루프의 파이프라인을 그린 뒤, 각 단계가 만드는 현상(UnboundLocalError, 상수 폴딩, pyc 캐시, 지역 변수 속도)과 연결해 설명하면 깊이가 드러난다.",
 "sum": "CPython은 소스를 토큰화→PEG 파싱(AST)→심볼 테이블→바이트코드 컴파일한 코드 객체를 스택 기반 평가 루프가 프레임 단위로 해석한다. 바이트코드와 .pyc(헤더 16바이트+marshal)는 구현 세부라 버전마다 바뀌며, 지역 변수 판정·상수 폴딩 같은 현상은 컴파일 단계에서 결정된다.",
 "essay": {
  "q": "CPython의 실행 모델에 대하여 가. 소스 코드에서 실행까지의 처리 단계 나. 스택 기반 가상 머신과 프레임 구조 다. 바이트코드 캐시(.pyc)의 구조와 무효화 방식 라. 주요 파이썬 구현체 비교와 선택 기준을 설명하시오.",
  "intro": "파이썬은 언어 사양이고 CPython은 \"컴파일+해석\" 2단계로 동작하는 참조 구현이다.",
  "body": [
   "처리 단계: 토큰화 → PEG 파서(PEP 617) → AST → 심볼 테이블 → 코드 객체(상수 폴딩) → ceval 평가 루프",
   "스택 VM: 값 스택·LOAD_FAST 배열 접근, 3.11 지연 프레임(_PyInterpreterFrame), 디스패치 비용과 특수화",
   ".pyc: PEP 3147 __pycache__, 16바이트 헤더(매직·플래그·mtime·크기), PEP 552 해시 기반, compileall 배포 전략",
   "구현체: CPython(C 확장)·PyPy(트레이싱 JIT)·MicroPython(임베디드)·GraalPy(JVM 연동) 비교표"
  ],
  "concl": "성능 문제를 다룰 때 바이트코드·프레임 수준의 실행 모델을 이해해야 측정 결과를 올바르게 해석하고 구현체·버전을 근거 있게 고를 수 있다.",
  "kw": [
   "PEG 파서",
   "AST",
   "심볼 테이블",
   "코드 객체",
   "바이트코드",
   "평가 루프",
   "프레임",
   ".pyc",
   "PyPy"
  ]
 },
 "rel": [
  "rt-specializing",
  "lc-scope",
  "rt-import"
 ]
},
{
 "id": "rt-specializing",
 "s": "rt",
 "area": "인터프리터 내부",
 "title": "적응형 특수화 인터프리터와 JIT",
 "kw": [
  "PEP 659",
  "quickening",
  "인라인 캐시",
  "탈최적화",
  "제로 코스트 예외",
  "PEP 744",
  "copy-and-patch",
  "꼬리 호출 인터프리터"
 ],
 "cues": [
  [
   "PEP 659 적응형 특수화 인터프리터의 동작 원리는?",
   "① 일반 명령(BINARY_OP 등)이 몇 번 실행되며 워밍업되면 ② 관찰한 타입에 맞는 특수 명령(BINARY_OP_ADD_INT 등)으로 바이트코드를 제자리에서 교체(quickening)하고 ③ 명령 뒤 인라인 캐시(CACHE 칸)에 타입 버전·딕셔너리 키 버전 등을 저장한다. ④ 가드가 실패하면 일반 명령으로 탈최적화했다가 카운터 백오프 후 다시 특수화한다. 3.11 도입."
  ],
  [
   "특수화가 효과적인 이유를 \"동적 타입 언어의 본질\"과 연결하면?",
   "파이썬 코드는 이론상 어떤 타입이든 받지만 실제로 한 지점에서 보는 타입은 대부분 하나다(타입 안정성). 그래서 일반 경로의 타입 디스패치·딕셔너리 조회를 값싼 가드 1~2개 + 직접 접근으로 바꿀 수 있다. 3.11은 pyperformance 기준 3.10보다 평균 약 25% 빨라졌다."
  ],
  [
   "3.11 제로 코스트 예외란?",
   "try 진입 시 블록 스택에 핸들러를 push하던 SETUP_FINALLY 류 명령을 없애고, 코드 객체의 예외 테이블(co_exceptiontable)에 \"명령 범위 → 핸들러 위치\"를 저장한다. 예외가 없으면 try는 실행 비용이 거의 0이고, 예외가 나면 그때 테이블을 조회한다."
  ],
  [
   "3.13 실험적 JIT(PEP 744)의 구조는?",
   "뜨거운 루프(JUMP_BACKWARD 카운터)에서 특수화된 바이트코드(Tier 1)를 마이크로 연산 트레이스(Tier 2 uop)로 바꾸고 최적화(타입 전파·가드 제거)한 뒤, 빌드 시 LLVM으로 미리 만든 기계어 스텐실을 복사·패치(copy-and-patch)해 기계어를 만든다. 런타임에 LLVM이 필요 없고 --enable-experimental-jit 빌드 옵션이며 기본 비활성이다."
  ],
  [
   "3.14 꼬리 호출 인터프리터는 무엇이고 꼬리 재귀 최적화와 어떻게 다른가?",
   "각 명령 핸들러를 별도 C 함수로 만들고 다음 핸들러를 꼬리 호출(Clang 19+의 musttail)로 넘기는 디스패치 방식이다. 거대한 switch 함수보다 레지스터 할당이 좋아 pyperformance 기하평균 3~5% 빨라진다(3.14 새 기능 문서 기준). opt-in 빌드 옵션 --with-tail-call-interp이며, 파이썬 함수의 꼬리 호출 최적화와는 무관하다."
  ],
  [
   "CPython JIT과 PyPy JIT의 성능 기대치를 비교하면?",
   "PyPy는 메타 트레이싱 JIT으로 오래 도는 순수 파이썬 루프에서 수 배 빠를 수 있지만 워밍업과 C 확장 호환 비용이 있다. CPython JIT은 호환성 우선의 보수적 설계로 3.15.0 기준 x86-64 Linux에서 표준 인터프리터 대비 기하평균 한 자릿수 % 개선 수준이다. I/O·C 확장 중심 서비스는 체감이 거의 없다."
  ]
 ],
 "notes": "## 1. 개념\n- **Faster CPython** 프로젝트(3.11~)의 핵심은 \"타입은 동적이지만 실제 실행은 대체로 단형(monomorphic)이다\"라는 관찰이다.\n- 3단계 계층으로 이해하면 쉽다: Tier 1 = 적응형 특수화 인터프리터(PEP 659, 3.11), Tier 2 = 마이크로 연산(uop) 트레이스와 최적화기(3.13), 그 뒤 = JIT(copy-and-patch, PEP 744, 3.13 실험).\n- 모두 **CPython 구현 세부(언어 사양 아님)**로, 특수 명령 이름은 버전마다 바뀐다.\n\n## 2. PEP 659: 특수화와 인라인 캐시\n- **quickening**: 실행 중 일반 명령을 특수 명령으로 제자리 교체한다. 명령 뒤에 CACHE 칸을 예약해 타입 버전, 딕셔너리 키 버전, 슬롯 오프셋 등을 저장한다.\n- **가드와 탈최적화**: 특수 명령은 먼저 가드(예: \"두 피연산자가 정확히 int인가\")를 확인하고, 실패하면 일반 경로로 떨어진 뒤 카운터가 차면 새 타입으로 다시 특수화한다.\n\n| 명령 계열 | 일반 경로 비용 | 특수 명령 예 | 가드 |\n|---|---|---|---|\n| LOAD_ATTR | MRO·디스크립터·__dict__ 탐색 | LOAD_ATTR_INSTANCE_VALUE, LOAD_ATTR_SLOT | 타입 버전 태그 |\n| LOAD_GLOBAL | globals→builtins dict 조회 2회 | LOAD_GLOBAL_BUILTIN, LOAD_GLOBAL_MODULE | dict 키 버전 |\n| BINARY_OP | 타입별 슬롯 디스패치 | BINARY_OP_ADD_INT, BINARY_OP_ADD_UNICODE | 정확한 타입 일치 |\n| CALL | 범용 호출 규약 | CALL_LEN, CALL_PY_EXACT_ARGS | 호출 대상 동일성 |\n| FOR_ITER | 범용 이터레이터 프로토콜 | FOR_ITER_LIST, FOR_ITER_RANGE | 이터레이터 타입 |\n\n~~~python\nimport dis\n\ndef add(a, b):\n    return a + b\n\ndef names(f):\n    return [i.opname for i in dis.get_instructions(f, adaptive=True)]\n\nprint(names(add))  # → ['RESUME', 'LOAD_FAST_LOAD_FAST', 'BINARY_OP', 'RETURN_VALUE']\nfor _ in range(1000):\n    add(1, 2)\nprint(names(add))  # → ['RESUME_CHECK', 'LOAD_FAST_LOAD_FAST', 'BINARY_OP_ADD_INT', 'RETURN_VALUE']\nfor _ in range(1000):          # 타입이 바뀌면 가드 실패 → 탈최적화 → 재특수화\n    add(\"x\", \"y\")\nprint(names(add))  # → ['RESUME_CHECK', 'LOAD_FAST_LOAD_FAST', 'BINARY_OP_ADD_UNICODE', 'RETURN_VALUE']\n~~~\n\n~~~python\nimport dis\n\nclass P:\n    def __init__(self, x):\n        self.x = x\n\nclass Q:\n    __slots__ = (\"x\",)\n    def __init__(self, x):\n        self.x = x\n\ndef getx(p):\n    return p.x\n\ndef size(seq):\n    return len(seq)\n\nfor _ in range(1000):\n    getx(P(1)); size([1])\nspec = lambda f: [i.opname for i in dis.get_instructions(f, adaptive=True) if \"_\" in i.opname and i.opname.startswith((\"LOAD_ATTR\", \"LOAD_GLOBAL\", \"CALL\"))]\nprint(spec(getx), spec(size))  # → ['LOAD_ATTR_INSTANCE_VALUE'] ['LOAD_GLOBAL_BUILTIN', 'CALL_LEN']\nfor _ in range(2000):\n    getx(Q(1))\nprint(spec(getx))  # → ['LOAD_ATTR_SLOT']\n~~~\n\n## 3. 제로 코스트 예외(3.11)\n- 이전에는 try 진입마다 SETUP_FINALLY로 블록 스택에 핸들러를 push했다. 3.11부터 **예외 테이블**(co_exceptiontable)에 \"명령 범위 → 핸들러\"를 기록하고, 예외가 발생할 때만 조회한다. 정상 경로의 try 비용은 사실상 NOP 하나다.\n- 설계 판단: \"예외는 드물다\"는 가정에 최적화한 것이다. 예외를 일상 흐름 제어로 남발하면(EAFP라도 실패가 잦으면) 예외 객체 생성·트레이스백 비용은 여전히 크다.\n\n~~~python\nimport dis\n\ndef h(x):\n    try:\n        return 10 // x\n    except ZeroDivisionError:\n        return 0\n\nops = {i.opname for i in dis.get_instructions(h)}\nprint(\"SETUP_FINALLY\" in ops, \"PUSH_EXC_INFO\" in ops)  # → False True\nprint(len(h.__code__.co_exceptiontable) > 0)  # → True\nprint(h(5), h(0))  # → 2 0\n~~~\n\n## 4. JIT과 새 인터프리터\n- **3.13 JIT(PEP 744)**: 뜨거운 루프의 Tier 1 명령을 uop 트레이스로 바꾸고 최적화한 다음, 빌드 시 LLVM이 만든 기계어 조각(스텐실)을 복사해 주소·상수만 패치한다(copy-and-patch). 컴파일이 매우 빠르고 런타임에 LLVM 의존이 없다. --enable-experimental-jit 빌드 옵션, PYTHON_JIT 환경 변수로 켜고 끈다.\n- **3.14**: Windows·macOS 공식 바이너리에 실험적 JIT 포함(기본 비활성), sys._jit 네임스페이스로 상태 확인. 꼬리 호출 인터프리터(opt-in, Clang 19+, PGO 권장)로 pyperformance 기하평균 3~5% 향상.\n- **3.15**: JIT 프런트엔드를 트레이스 기록 방식으로 재작성하고 참조 카운트 감소 분기를 제거하는 등 대폭 개선. 3.15.0 출시 공지 기준 x86-64 Linux에서 표준 인터프리터 대비 기하평균 약 7~8%, AArch64 macOS에서 꼬리 호출 인터프리터 대비 약 11~12% 빠름(확인 필요). Windows 64비트 공식 바이너리는 꼬리 호출 인터프리터를 쓴다. JIT을 정식 지원으로 가는 로드맵이던 PEP 836은 2026.10.19 철회됐다.\n\n~~~python\n# Python 3.14\nimport sys\njit = sys._jit\nprint(callable(jit.is_available), callable(jit.is_enabled))  # → True True\nprint(\"예:\", jit.is_available(), jit.is_enabled())  # 예: True False (이 컨테이너 빌드: JIT 포함, 기본 비활성)\n~~~\n\n| 구분 | CPython 특수화(3.11+) | CPython JIT(3.13+ 실험) | PyPy |\n|---|---|---|---|\n| 방식 | 바이트코드 제자리 교체 | uop 트레이스 + copy-and-patch | 메타 트레이싱 JIT |\n| 기본 활성 | 예 | 아니오 | 예 |\n| 기대 효과 | 3.11 평균 약 25% | 한 자릿수 % 개선 | 순수 파이썬 루프 수 배 가능 |\n| C 확장 호환 | 완전 | 완전 | cpyext 에뮬레이션 비용 |\n\n## 5. 설계 판단·성능 기대치\n- 이득은 **순수 파이썬 핫 루프**에 집중된다. 시간 대부분이 NumPy·DB 드라이버·네트워크 대기인 서비스는 인터프리터 개선의 체감이 작다. 먼저 프로파일링으로 병목이 바이트코드 실행인지 확인한다.\n- 특수화를 돕는 코드 습관: 한 지점의 타입을 일정하게 유지, 인스턴스 속성은 __init__에서 모두 초기화(공유 키·인라인 값 유지), 핫 루프에서 클래스·전역 딕셔너리를 수정하지 않기(버전 태그 무효화).\n- 업그레이드 자체가 가장 값싼 최적화다. 3.10→3.11 전환만으로 코드 수정 없이 평균 25% 이득이 났다.\n\n> 기술사 포인트: 특수화(Tier 1) → uop 최적화(Tier 2) → copy-and-patch JIT의 계층을 그리고, \"타입 안정성 가정 + 가드 + 탈최적화\"라는 공통 원리로 묶은 뒤, PyPy와 달리 호환성을 우선한 설계 선택이라는 견해로 마무리한다.",
 "sum": "3.11의 PEP 659는 실행 중 관찰한 타입에 맞춰 바이트코드를 특수 명령으로 교체하고 인라인 캐시·가드·탈최적화로 동적 디스패치 비용을 줄였으며, 예외 테이블로 try를 무비용화했다. 3.13 실험적 JIT은 uop 트레이스를 copy-and-patch로 기계어화하고, 3.14 꼬리 호출 인터프리터와 3.15 JIT 개선이 이어지지만 이득은 순수 파이썬 핫 루프에 집중된다.",
 "essay": {
  "q": "CPython 성능 개선(Faster CPython)에 대하여 가. 적응형 특수화 인터프리터(PEP 659)의 동작 원리 나. 제로 코스트 예외 다. 실험적 JIT(PEP 744)의 구조와 copy-and-patch 기법 라. PyPy와 비교한 설계 철학과 성능 기대치를 설명하시오.",
  "intro": "동적 타입 언어라도 실제 실행 지점의 타입은 대부분 안정적이라는 관찰이 Faster CPython의 출발점이다.",
  "body": [
   "PEP 659: quickening, 인라인 캐시(타입 버전·dict 키 버전), 가드 실패 시 탈최적화와 재특수화, LOAD_ATTR_INSTANCE_VALUE 등 예",
   "제로 코스트 예외: SETUP_FINALLY 제거, co_exceptiontable 조회, 정상 경로 비용 0",
   "JIT: Tier 2 uop 트레이스 → 최적화 → 빌드 시 LLVM 스텐실 copy-and-patch, 기본 비활성, 3.14 꼬리 호출 인터프리터, 3.15 개선",
   "PyPy 비교: 메타 트레이싱·추적 GC vs 호환성 우선 점진 개선, 워크로드별 기대치"
  ],
  "concl": "인터프리터 최적화는 업그레이드만으로 얻는 무료 성능이지만, 서비스 성능은 결국 알고리즘·I/O 구조가 좌우하므로 측정 기반으로 기대치를 관리해야 한다.",
  "kw": [
   "PEP 659",
   "quickening",
   "인라인 캐시",
   "탈최적화",
   "예외 테이블",
   "PEP 744",
   "copy-and-patch",
   "Tier 2",
   "PyPy"
  ]
 },
 "rel": [
  "rt-cpython",
  "rt-perf",
  "rt-profiling"
 ]
},
{
 "id": "rt-memory",
 "s": "rt",
 "area": "인터프리터 내부",
 "title": "메모리 관리와 가비지 컬렉션",
 "kw": [
  "참조 카운팅",
  "순환 참조",
  "세대별 GC",
  "pymalloc",
  "불멸 객체(PEP 683)",
  "weakref",
  "tracemalloc",
  "gc.freeze"
 ],
 "cues": [
  [
   "CPython 메모리 관리의 세 구성 요소는?",
   "① 참조 카운팅: 모든 객체의 ob_refcnt가 0이 되는 즉시 해제(주 메커니즘) ② 순환 GC: 참조 카운팅이 못 잡는 순환 참조를 세대별로 수집(gc 모듈) ③ pymalloc: 512바이트 이하 작은 객체용 할당기(64비트에서 1 MiB 아레나 → 풀 → 블록). free-threaded 빌드는 mimalloc을 쓴다(3.13~)."
  ],
  [
   "순환 GC가 \"도달 불가능한\" 객체를 찾는 알고리즘은?",
   "① 대상 세대의 컨테이너 객체마다 참조 카운트를 gc_refs로 복사 ② tp_traverse로 집합 내부 참조만큼 gc_refs를 감소 ③ gc_refs>0인 객체는 외부에서 참조되는 루트이므로 거기서 도달 가능한 객체를 모두 살림 ④ 남은 것이 도달 불가능 → 약한 참조 콜백·파이널라이저(PEP 442, 3.4) 처리 후 해제. 루트 집합을 따로 스캔하지 않는 것이 특징."
  ],
  [
   "세대별 GC의 원리와 3.14에서 있었던 변화는?",
   "\"대부분의 객체는 젊어서 죽는다\"는 세대 가설에 따라 새 객체를 0세대에 두고 할당−해제 차이가 임계값을 넘으면 수집, 살아남으면 승격한다. 3.13 기본 임계값은 (2000, 10, 10)(3.12까지 700). 3.14.0~3.14.4는 young/old 2세대 증분 GC였으나 운영 환경 메모리 압박 보고로 3.14.5부터 3.13의 세대별 GC로 되돌렸고 3.15도 세대별이다."
  ],
  [
   "불멸 객체(PEP 683, 3.12)는 무엇이고 왜 필요한가?",
   "None, True, 작은 정수 같은 객체의 참조 카운트를 매우 큰 고정값으로 두어 증감하지 않게 한 것이다. 참조 카운트 쓰기로 인한 캐시 라인 무효화·fork 후 copy-on-write 페이지 복사를 줄이고, 인터프리터 간 공유와 free-threading의 전제가 된다. 그래서 3.12부터 sys.getrefcount(None)은 실제 참조 수가 아니다."
  ],
  [
   "__del__을 쓸 때 주의점과 대안은?",
   "실행 시점이 보장되지 않고(다른 구현은 GC 시점), 순환 안에 있으면 GC 때 실행되며, 예외는 무시되고 경고만 나고, 객체를 부활시킬 수도 있다. 자원 해제는 with 문(컨텍스트 매니저)으로 명시적으로 하고, 객체 소멸 시 정리 콜백이 필요하면 weakref.finalize를 쓴다."
  ],
  [
   "메모리 누수를 진단하는 절차는?",
   "① RSS 추이로 누수 여부 확인 ② tracemalloc.start() 후 시점별 스냅샷을 compare_to로 비교해 증가한 소스 줄 찾기 ③ gc.get_referrers·objgraph 등으로 누가 붙잡고 있는지 추적 ④ 흔한 원인: 전역 캐시·무한 lru_cache·클로저/바운드 메서드가 잡은 참조·예외 트레이스백 보관. pymalloc 아레나 단편화로 RSS가 줄지 않는 것은 누수가 아닐 수 있다."
  ]
 ],
 "notes": "## 1. 개념\n- CPython은 **참조 카운팅(주) + 순환 GC(보조) + pymalloc 할당기**로 메모리를 관리한다.\n- 언어 사양은 객체가 \"언제\" 해제되는지 보장하지 않는다. 참조 카운트 0에서 즉시 해제되는 결정적 소멸은 **CPython 구현 세부**이며, PyPy·GraalPy는 추적 GC를 쓴다. 그래서 파일·소켓은 소멸에 기대지 말고 with로 닫아야 한다.\n\n## 2. 참조 카운팅\n- 모든 PyObject는 ob_refcnt를 가진다. 이름 바인딩·컨테이너 저장·인자 전달 때 증가, 해제 때 감소하고 0이 되면 tp_dealloc이 즉시 메모리를 돌려준다.\n- 장점: 즉시·점진 해제로 정지 시간이 없다. 단점: 모든 대입이 메모리 쓰기를 유발하고(캐시·fork CoW에 불리), 스레드 안전을 위해 GIL이 필요했으며, **순환 참조를 못 잡는다**.\n- free-threaded 빌드(PEP 703)는 소유 스레드는 비원자적으로, 다른 스레드는 원자적으로 세는 바이어스드 참조 카운팅을 쓴다.\n\n~~~python\nimport sys, weakref\n\nclass Obj:\n    pass\n\na = Obj()\nbase = sys.getrefcount(a)      # a + getrefcount 인자 = 2\nb = a\nbox = [a]\nprint(sys.getrefcount(a) - base)  # → 2\ndel b; box.clear()\nr = weakref.ref(a)              # 약한 참조는 카운트를 올리지 않음\nweakref.finalize(a, print, \"finalize: 즉시 회수됨\")\ndel a                           # 카운트 0 → 즉시 해제(CPython)\nprint(r())  # → None   (그 직전 줄에 \"finalize: 즉시 회수됨\" 출력)\nprint(sys.getrefcount(None) > 10**9)  # → True  (3.12+ 불멸 객체, PEP 683)\n~~~\n\n## 3. 순환 GC(세대별)\n- 추적 대상은 다른 객체를 담을 수 있는 **컨테이너 객체**(list, dict, 사용자 클래스 인스턴스 등)뿐이다. int·str은 순환을 만들 수 없어 추적하지 않는다.\n- 알고리즘: 참조 카운트를 gc_refs로 복사 → 집합 내부 참조만큼 감소 → 0보다 큰 객체(외부 참조 있음)에서 도달 가능한 것을 살림 → 나머지 해제. PEP 442(3.4) 이후 __del__이 있는 순환도 수집된다.\n- gc.freeze()(3.7): fork 전 모든 객체를 영구 세대로 옮겨 GC가 건드리지 않게 해 prefork 서버의 copy-on-write 페이지 복사를 줄인다.\n\n~~~python\nimport gc, weakref\n\nclass Node:\n    def __init__(self):\n        self.other = None\n\ngc.disable()                    # 자동 수집을 끄고 관찰\na, b = Node(), Node()\na.other, b.other = b, a         # 순환 참조\nra = weakref.ref(a)\ndel a, b\nprint(ra() is not None)  # → True   (참조 카운팅만으로는 회수 불가)\nn = gc.collect()\nprint(ra() is None, n >= 2)  # → True True\ngc.enable()\nprint(\"예:\", gc.get_threshold())  # 예: (2000, 10, 10)  — 3.13 기준, 3.12까지는 (700, 10, 10)\n~~~\n\n| 버전 | GC 방식 | 기본 임계값(이 컨테이너 실측) | sys.getrefcount(None) |\n|---|---|---|---|\n| 3.11 | 3세대 | (700, 10, 10) | 실제 참조 수(예: 3733) |\n| 3.12 | 3세대 + 불멸 객체 | (700, 10, 10) | 4294967295 |\n| 3.13 | 3세대 | (2000, 10, 10) | 4294967295 |\n| 3.14.0~3.14.4 | 증분 GC(young/old) | — | 큰 고정값 |\n| 3.14.5+, 3.15 | 3.13 세대별로 복귀 | (2000, 10, 10) | 3221225472 |\n\n## 4. pymalloc과 할당 계층\n- 계층: OS(mmap) → pymalloc 아레나(64비트 1 MiB, 32비트 256 KiB) → 풀(크기 클래스별) → 블록. 512바이트 초과 요청은 PyMem_RawMalloc(시스템 malloc)으로 넘긴다(docs.python.org C API 메모리 관리 문서).\n- 아레나는 안의 모든 블록이 비어야 OS에 반환되므로, 장수 객체가 흩어져 있으면 **단편화로 RSS가 줄지 않는다**. 이는 누수가 아니라 할당기 특성이다.\n- 3.13부터 free-threaded 빌드는 스레드별 mimalloc 힙을 필수로 쓰고, 일반 빌드도 PYTHONMALLOC=mimalloc으로 선택 가능하다.\n\n## 5. 누수 진단: tracemalloc과 weakref\n~~~python\nimport tracemalloc\n\ntracemalloc.start()\nbefore = tracemalloc.take_snapshot()\nleak = [str(i) * 10 for i in range(100_000)]   # 의심 지점(이 파일 5번째 줄)\nafter = tracemalloc.take_snapshot()\ntop = after.compare_to(before, \"lineno\")[0]\nprint(top.traceback[0].lineno, top.size_diff > 5_000_000)  # → 5 True\ncur, peak = tracemalloc.get_traced_memory()\nprint(peak >= cur > 5_000_000)  # → True\ntracemalloc.stop()\n~~~\n- 캐시는 weakref.WeakValueDictionary로 만들면 캐시 자신이 객체 수명을 늘리지 않는다. 바운드 메서드·클로저·예외의 __traceback__(프레임과 지역 변수를 붙잡음)이 흔한 누수 경로다.\n\n## 6. 버전별 변화·최신 동향\n- 3.4 PEP 442 안전한 파이널라이저, tracemalloc(PEP 454). 3.7 gc.freeze. 3.12 불멸 객체(PEP 683). 3.13 mimalloc 도입·free-threaded 빌드. 3.14 sys._is_immortal() 추가, 증분 GC 도입(3.14.0~3.14.4) 후 3.14.5에서 세대별 GC로 복귀. 3.15 세대별 GC 유지, __dict__·__weakref__ 디스크립터를 인터프리터당 하나로 공유해 클래스 생성 속도 개선·참조 순환 감소.\n\n> 기술사 포인트: \"참조 카운팅이 즉시성, 순환 GC가 완전성, pymalloc이 할당 속도\"를 담당하는 역할 분담 구조로 답하고, 3.14 증분 GC 도입·철회 사례를 들어 \"정지 시간 vs 메모리 사용량\"이라는 GC 설계의 근본 트레이드오프를 견해로 제시한다.",
 "sum": "CPython은 참조 카운트가 0이 되면 즉시 해제하고, 그것이 못 잡는 순환 참조는 세대별 순환 GC가 gc_refs 감산 알고리즘으로 수집하며, 작은 객체는 pymalloc 아레나·풀·블록에서 빠르게 할당한다. 3.12 불멸 객체, 3.13 mimalloc, 3.14 증분 GC 도입과 3.14.5 철회가 최근 변화이며 누수는 tracemalloc 스냅샷 비교로 진단한다.",
 "essay": {
  "q": "CPython의 메모리 관리에 대하여 가. 참조 카운팅의 원리와 한계 나. 세대별 순환 가비지 컬렉터의 알고리즘 다. pymalloc 할당기 구조와 단편화 라. 3.12~3.15의 변화(불멸 객체, 증분 GC 도입과 철회)와 메모리 누수 진단 방법을 설명하시오.",
  "intro": "CPython은 참조 카운팅을 주 메커니즘으로, 순환 GC를 보조로, pymalloc을 할당 계층으로 하는 혼합 방식이다.",
  "body": [
   "참조 카운팅: ob_refcnt, 즉시 해제·정지 시간 없음, 쓰기 비용·GIL 필요성·순환 참조 한계, 바이어스드 참조 카운팅(PEP 703)",
   "순환 GC: 컨테이너만 추적, gc_refs 복사·감산·도달성, 세대 가설과 임계값 (2000,10,10), PEP 442, gc.freeze",
   "pymalloc: 512바이트 이하, 아레나(1 MiB)·풀·블록, 단편화로 RSS 미반환, mimalloc(3.13)",
   "최근 변화와 진단: PEP 683 불멸 객체, 3.14 증분 GC 도입 후 3.14.5 복귀, tracemalloc 스냅샷 비교·weakref 캐시"
  ],
  "concl": "GC 설계는 정지 시간·처리량·메모리 사용량의 트레이드오프이며, 3.14 증분 GC 철회는 벤치마크보다 운영 환경 데이터가 최종 판단 기준임을 보여준다.",
  "kw": [
   "참조 카운팅",
   "순환 참조",
   "세대별 GC",
   "gc_refs",
   "pymalloc",
   "아레나",
   "불멸 객체",
   "PEP 683",
   "tracemalloc"
  ]
 },
 "rel": [
  "lc-object",
  "rt-gil",
  "rt-profiling"
 ]
},
{
 "id": "rt-import",
 "s": "rt",
 "area": "인터프리터 내부",
 "title": "임포트 시스템과 모듈",
 "kw": [
  "sys.modules",
  "finder/loader",
  "ModuleSpec",
  "sys.path",
  "네임스페이스 패키지",
  "순환 임포트",
  "lazy import(PEP 810)",
  ".start 파일(PEP 829)"
 ],
 "cues": [
  [
   "import x 문이 실행될 때 내부 처리 순서는?",
   "① sys.modules 캐시 확인(있으면 즉시 바인딩) ② sys.meta_path의 finder들에 find_spec 질의(내장 → frozen → 경로 기반 PathFinder가 sys.path 순회) ③ 얻은 ModuleSpec(PEP 451)으로 loader가 모듈 객체 생성 ④ 실행 전에 sys.modules에 먼저 등록 ⑤ loader.exec_module로 모듈 코드 실행 ⑥ 현재 네임스페이스에 이름 바인딩. 모듈 코드는 프로세스당 한 번만 실행된다."
  ],
  [
   "모듈을 실행하기 전에 sys.modules에 먼저 등록하는 이유와 부작용은?",
   "순환 임포트 시 무한 재귀를 막기 위해서다. 부작용으로 순환 중에는 \"부분 초기화된\" 모듈 객체가 보이므로 from a import f처럼 아직 정의되지 않은 이름을 가져오면 ImportError(cannot import name ... partially initialized module)가 난다."
  ],
  [
   "순환 임포트를 해결하는 방법은?",
   "① 공통 의존을 제3 모듈로 분리(근본 해결) ② from a import f 대신 import a 후 a.f로 늦게 접근 ③ 사용하는 함수 안에서 지역 임포트 ④ 타입 힌트용이면 if TYPE_CHECKING 블록 ⑤ 3.15에서는 lazy import(PEP 810)로 실제 사용 시점까지 로딩 지연."
  ],
  [
   "일반 패키지와 네임스페이스 패키지(PEP 420)의 차이는?",
   "일반 패키지는 __init__.py가 있어 하나의 디렉터리에 묶이고 임포트 시 __init__.py가 실행된다. 네임스페이스 패키지(3.3)는 __init__.py 없이 sys.path 여러 위치의 같은 이름 디렉터리를 합쳐 하나의 패키지로 본다(__path__가 _NamespacePath, __file__ 없음). 여러 배포판이 하나의 최상위 이름을 나눠 쓰는 플러그인 구조에 쓴다."
  ],
  [
   "PEP 810 명시적 지연 임포트(3.15)의 문법·제약·동작은?",
   "lazy import json, lazy from pathlib import Path처럼 쓰며 모듈 최상위에서만 허용된다(함수·클래스 본문·try 블록 안, lazy from x import *, lazy from __future__는 SyntaxError). 실행 시 프록시(types.LazyImportType)만 바인딩하고 sys.modules에 넣지 않으며, 이름을 처음 사용할 때 실제 임포트(reify)한다. 실패 오류는 첫 사용 지점에서 난다. -X lazy_imports, PYTHON_LAZY_IMPORTS, sys.set_lazy_imports_filter()로 전역 제어하고 __lazy_modules__로 점진 전환한다."
  ],
  [
   "PEP 829 .start 파일은 무엇을 해결하는가?",
   ".pth 파일의 import 줄은 시작 시 exec로 임의 코드를 실행해 공격 표면이 넓고 숨기기 쉬웠다. 3.15는 pkg.mod:callable 형식의 진입점을 적는 .start 파일을 도입해, 같은 이름의 .start가 있으면 .pth의 import 줄을 무시한다. sys.path 확장 줄은 그대로이며, .pth import 줄은 단계적으로(3.18~ 무시, 3.20~ 경고 예정) 폐기된다."
  ]
 ],
 "notes": "## 1. 개념\n- 모듈은 하나의 네임스페이스를 가진 객체이고, import는 \"찾기(find) → 적재(load) → 실행(exec) → 바인딩\"을 수행하는 **런타임 문장**이다. 모듈 최상위 코드는 프로세스당 한 번만 실행되고 결과는 sys.modules에 캐시된다.\n- 임포트 시스템 자체가 importlib으로 파이썬 코드로 구현되어 있고(frozen 모듈로 내장), finder/loader 프로토콜(PEP 302)과 ModuleSpec(PEP 451, 3.4)으로 확장할 수 있다.\n\n## 2. 처리 흐름\n| 단계 | 담당 | 설명 |\n|---|---|---|\n| 캐시 확인 | sys.modules | 있으면 즉시 반환(재실행 없음) |\n| 찾기 | sys.meta_path의 finder | BuiltinImporter → FrozenImporter → PathFinder(sys.path 순회, sys.path_importer_cache) |\n| 명세 | ModuleSpec | name, loader, origin, submodule_search_locations, cached |\n| 생성·등록 | loader.create_module | 실행 전에 sys.modules에 먼저 등록(순환 대비) |\n| 실행 | loader.exec_module | 소스 또는 .pyc 코드 객체를 모듈 __dict__에서 실행 |\n| 바인딩 | IMPORT_NAME 등 | 현재 네임스페이스에 이름 저장 |\n\n- sys.path 구성: 스크립트 디렉터리(또는 -I·-P에서 제외) → PYTHONPATH → 표준 라이브러리 → site-packages(.pth로 확장). 스크립트 이름이 표준 모듈과 같으면 가려지는 **섀도잉** 사고가 흔하다.\n\n~~~python\nimport importlib, os, sys, tempfile\nd = tempfile.mkdtemp()\nos.makedirs(os.path.join(d, \"shop\"))\nwith open(os.path.join(d, \"shop\", \"__init__.py\"), \"w\", encoding=\"utf-8\") as f:\n    f.write(\"print('  shop/__init__ 실행')\\n\")\nwith open(os.path.join(d, \"shop\", \"cart.py\"), \"w\", encoding=\"utf-8\") as f:\n    f.write(\"print('  cart 실행')\\nCOUNT = 0\\n\")\nsys.path.insert(0, d)\n\nimport shop.cart          # → shop/__init__ 실행, cart 실행 (부모 패키지가 먼저)\nimport shop.cart          # 두 번째는 sys.modules 캐시 → 출력 없음\nspec = shop.cart.__spec__\nprint(spec.name, type(spec.loader).__name__)  # → shop.cart SourceFileLoader\nprint(spec.origin.endswith(os.path.join(\"shop\", \"cart.py\")))  # → True\nshop.cart.COUNT = 99\nimportlib.reload(shop.cart)  # → cart 실행 (같은 모듈 객체에서 재실행)\nprint(shop.cart.COUNT, \"shop\" in sys.modules)  # → 0 True\n~~~\n\n## 3. 패키지와 상대 임포트\n- 일반 패키지: __init__.py가 있으며 패키지 임포트 시 실행된다. __path__ 리스트가 하위 모듈 검색 위치다.\n- 네임스페이스 패키지(PEP 420, 3.3): __init__.py가 없고 여러 sys.path 위치의 디렉터리를 합친다.\n- 상대 임포트(from . import x)는 모듈의 __package__/__spec__.parent 기준이다. 스크립트로 직접 실행하면(__name__ == '__main__') 부모 패키지 정보가 없어 상대 임포트가 실패하므로 python -m pkg.mod로 실행한다.\n\n~~~python\nimport os, sys, tempfile\nroots = [tempfile.mkdtemp(), tempfile.mkdtemp()]\nfor root, name in zip(roots, [\"alpha\", \"beta\"]):\n    os.makedirs(os.path.join(root, \"plugins\"))      # __init__.py 없음\n    with open(os.path.join(root, \"plugins\", name + \".py\"), \"w\", encoding=\"utf-8\") as f:\n        f.write(f\"NAME = '{name}'\\n\")\n    sys.path.append(root)\n\nimport plugins.alpha, plugins.beta\nprint(plugins.alpha.NAME, plugins.beta.NAME)  # → alpha beta\nprint(type(plugins.__path__).__name__, len(list(plugins.__path__)))  # → _NamespacePath 2\nprint(getattr(plugins, \"__file__\", None))  # → None\n~~~\n\n## 4. 순환 임포트\n- 실행 전에 sys.modules에 등록하므로 무한 재귀는 없지만, 순환 도중에는 **부분 초기화된 모듈**이 보인다. from a import f는 그 시점에 f가 없으면 실패하고, import a 후 함수 안에서 a.f로 접근하면 성공한다.\n\n~~~python\nimport os, sys, tempfile\nd = tempfile.mkdtemp()\nsrc = {\n    \"mod_a.py\": \"from mod_b import g\\ndef f():\\n    return 'f'\\n\",\n    \"mod_b.py\": \"from mod_a import f\\ndef g():\\n    return 'g'\\n\",\n    \"fix_a.py\": \"import fix_b\\ndef f():\\n    return 'f+' + fix_b.g()\\n\",\n    \"fix_b.py\": \"import fix_a\\ndef g():\\n    return 'g'\\ndef call():\\n    return fix_a.f()\\n\",\n}\nfor name, body in src.items():\n    with open(os.path.join(d, name), \"w\", encoding=\"utf-8\") as fh:\n        fh.write(body)\nsys.path.insert(0, d)\ntry:\n    import mod_a\nexcept ImportError as e:\n    print(\"partially initialized\" in str(e))  # → True\nimport fix_a\nprint(fix_a.f(), sys.modules[\"fix_b\"].call())  # → f+g f+g\n~~~\n\n## 5. 3.15 명시적 지연 임포트(PEP 810)\n- lazy import json처럼 쓰면 프록시만 바인딩하고, 이름을 처음 읽을 때 실제 임포트한다. 모듈 최상위에서만 허용되며 함수·클래스 본문·try 블록, star·__future__ 임포트는 SyntaxError다. globals()·모듈 __dict__ 조회는 프록시를 그대로 보여 준다.\n- 제어: -X lazy_imports=all|normal, PYTHON_LAZY_IMPORTS, sys.set_lazy_imports(), sys.set_lazy_imports_filter(), 모듈의 __lazy_modules__(3.15 미만은 무시하므로 점진 전환용). PEP는 CLI 도구 시작 시간 50~70% 감소 사례를 동기로 든다.\n\n~~~python\n# Python 3.15\nimport os, sys, tempfile, types\nd = tempfile.mkdtemp()\nwith open(os.path.join(d, \"heavy.py\"), \"w\", encoding=\"utf-8\") as f:\n    f.write(\"print('  heavy 로딩 실행')\\nVALUE = 42\\n\")\nsys.path.insert(0, d)\n\nlazy import heavy\nprint(\"heavy\" in sys.modules, isinstance(globals()[\"heavy\"], types.LazyImportType))  # → False True\nprint(heavy.VALUE)  # → heavy 로딩 실행 / 42  (첫 사용 시 로딩)\nprint(\"heavy\" in sys.modules)  # → True\ntry:\n    compile(\"def f():\\n    lazy import json\\n\", \"<s>\", \"exec\")\nexcept SyntaxError as e:\n    print(e.msg)  # → lazy import not allowed inside functions\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.3 네임스페이스 패키지(PEP 420), 3.4 ModuleSpec(PEP 451), 3.7 모듈 __getattr__(PEP 562)·-X importtime, 3.12 imp 모듈 제거.\n- 3.15: PEP 810 lazy import, PEP 829 .start 파일(pkg.mod:callable 진입점, 같은 이름 .start가 있으면 .pth의 import 줄 무시), __cached__를 임포트 시스템이 더 이상 설정하지 않음(__spec__.cached 사용)·__loader__·__package__ 폐기 예정, 임포트 락을 부모→자식 순서로 잡아 교착 해결.\n\n> 기술사 포인트: import를 \"sys.modules → finder → ModuleSpec → loader → exec → 바인딩\" 파이프라인으로 그리고, \"실행 전 등록\" 한 가지 설계 결정이 순환 임포트의 부분 초기화 현상을 낳는다는 인과로 설명한 뒤, PEP 810이 시작 시간 문제를 언어 차원에서 푼 동향으로 마무리한다.",
 "sum": "import는 sys.modules 캐시 확인 → meta_path finder가 ModuleSpec 생성 → loader가 모듈을 만들고 실행 전에 sys.modules에 등록 → 코드 실행 → 이름 바인딩 순으로 동작하며, 실행 전 등록 때문에 순환 임포트 시 부분 초기화 모듈이 보인다. 3.15는 최상위 전용 lazy import(PEP 810)로 시작 비용을 줄이고 .start 파일(PEP 829)로 .pth의 임의 코드 실행을 대체한다.",
 "essay": {
  "q": "파이썬 임포트 시스템에 대하여 가. import 문의 내부 처리 과정(finder, loader, ModuleSpec) 나. 일반 패키지와 네임스페이스 패키지 다. 순환 임포트의 발생 원리와 해결 방안 라. Python 3.15의 명시적 지연 임포트(PEP 810)와 .start 파일(PEP 829)을 설명하시오.",
  "intro": "import는 선언이 아니라 런타임에 찾기·적재·실행·바인딩을 수행하는 문장이며, importlib으로 구현된 확장 가능한 프로토콜이다.",
  "body": [
   "처리 과정: sys.modules → sys.meta_path(Builtin·Frozen·PathFinder) → ModuleSpec(PEP 451) → create/exec_module, 실행 전 등록",
   "패키지: __init__.py와 __path__, PEP 420 네임스페이스 패키지(_NamespacePath), 상대 임포트와 python -m",
   "순환 임포트: 부분 초기화 모듈, from-import 실패 원리, 모듈 분리·지연 접근·TYPE_CHECKING·lazy import",
   "3.15: lazy import 문법·최상위 제약·프록시와 reify·전역 제어(-X lazy_imports, filter, __lazy_modules__), .start 파일과 .pth import 줄 폐기 일정"
  ],
  "concl": "모듈 구조는 의존 방향을 한쪽으로 설계하는 것이 근본이며, lazy import는 시작 시간 최적화 도구이지 순환 의존 설계를 정당화하는 수단이 아니다.",
  "kw": [
   "sys.modules",
   "finder",
   "loader",
   "ModuleSpec",
   "sys.path",
   "PEP 420",
   "순환 임포트",
   "PEP 810",
   "PEP 829"
  ]
 },
 "rel": [
  "rt-cpython",
  "eg-api",
  "eg-packaging"
 ]
},
{
 "id": "rt-io",
 "s": "rt",
 "area": "입출력·직렬화",
 "title": "파일 입출력과 인코딩",
 "kw": [
  "io 계층(Raw/Buffered/Text)",
  "텍스트 vs 바이너리",
  "인코딩(PEP 686)",
  "개행 변환",
  "버퍼링·fsync",
  "pathlib",
  "mmap",
  "원자적 쓰기(os.replace)"
 ],
 "cues": [
  [
   "open()이 반환하는 객체의 3계층 구조는?",
   "텍스트 모드: TextIOWrapper(인코딩·디코딩, 개행 변환) → BufferedReader/Writer(버퍼링) → FileIO(원시 시스템 콜 read/write). 바이너리 모드는 Buffered 계층부터, buffering=0이면 FileIO만 반환한다. 각각 f.buffer, f.buffer.raw로 아래 계층에 접근할 수 있다(PEP 3116, io 모듈)."
  ],
  [
   "텍스트 모드와 바이너리 모드의 차이는?",
   "텍스트 모드는 str을 다루며 인코딩 변환과 범용 개행 처리(읽을 때 \\r\\n·\\r → \\n, 쓸 때 \\n → os.linesep 또는 newline 인자)를 한다. 바이너리 모드는 bytes를 그대로 다루며 변환이 없다. 이미지·압축·네트워크 페이로드·해시 계산은 바이너리, 사람이 읽는 텍스트는 encoding을 명시한 텍스트 모드를 쓴다."
  ],
  [
   "3.15의 기본 인코딩 변화(PEP 686)와 그 이전 동작은?",
   "3.14까지 encoding을 생략하면 로케일 인코딩(Windows의 cp949 등)을 써서 OS마다 결과가 달랐다(UTF-8 모드는 -X utf8로 opt-in, POSIX/C 로케일에서는 자동). 3.15는 UTF-8 모드를 기본으로 해 encoding 생략 시 UTF-8을 쓴다. PYTHONUTF8=0 또는 -X utf8=0으로 되돌릴 수 있고, encoding=\"locale\"(3.10)로 로케일을 명시할 수 있다. 가장 좋은 습관은 항상 encoding=\"utf-8\"을 명시하는 것."
  ],
  [
   "flush와 fsync의 차이는?",
   "flush()는 파이썬 버퍼의 내용을 OS(커널 페이지 캐시)로 넘길 뿐이고, os.fsync(fd)는 커널에게 디스크 등 저장 장치까지 기록하도록 요청한다. 전원 장애에도 데이터가 남아야 하면 flush → fsync가 필요하며, 이름 변경까지 보장하려면 디렉터리 fsync도 필요하다(POSIX)."
  ],
  [
   "원자적 파일 쓰기(atomic write) 패턴은?",
   "① 같은 디렉터리(같은 파일 시스템)에 임시 파일 생성 ② 내용 쓰기 → flush → os.fsync ③ os.replace(tmp, target)로 교체(3.3, POSIX에서 원자적 rename, Windows에서도 기존 파일 덮어씀) ④ 필요 시 디렉터리 fsync. 독자는 항상 옛 파일 아니면 새 파일 전체만 보게 되어 반쯤 쓴 설정 파일 문제를 막는다."
  ],
  [
   "수 GB 파일을 처리할 때의 전략은?",
   "① 텍스트는 for line in f로 줄 단위 스트리밍(내부 버퍼 사용) ② 바이너리는 iter(partial(f.read, 1<<20), b\"\")로 청크 처리 ③ 임의 접근·검색은 mmap으로 OS 페이지 캐시에 매핑해 bytes처럼 슬라이스 ④ read()로 통째로 읽기 금지. 해시·압축도 청크 단위 update로 일정한 메모리를 유지한다."
  ]
 ],
 "notes": "## 1. 개념\n- 파이썬 3의 입출력은 io 모듈(PEP 3116, 3.0, 3.1에서 C로 재작성)의 **계층형 스트림**이다. open()은 모드에 따라 서로 다른 계층의 객체를 조립해 돌려주는 팩토리다.\n- 핵심 구분: **str(텍스트) vs bytes(바이너리)**. 디스크와 네트워크에는 bytes만 있고, 텍스트는 인코딩이라는 약속을 거쳐야 str이 된다.\n\n## 2. io 계층 구조\n| 계층 | 클래스 | 역할 | 단위 |\n|---|---|---|---|\n| Text | TextIOWrapper, StringIO | 인코딩/디코딩, 개행 변환, 줄 단위 읽기 | str |\n| Buffered | BufferedReader/Writer/Random, BytesIO | 버퍼로 시스템 콜 횟수 축소 | bytes |\n| Raw | FileIO | os.read/os.write 직접 호출 | bytes |\n\n- 버퍼 크기는 파일의 st_blksize를 우선 쓰고, 없으면 io.DEFAULT_BUFFER_SIZE를 쓴다. 이 컨테이너 실측으로 3.13은 8192, 3.14·3.15는 131072바이트다(3.14 변경, What's New 항목은 확인 필요).\n- 대화형 터미널에 연결된 텍스트 스트림은 줄 버퍼링, 파일은 블록 버퍼링이다. 로그가 늦게 보이면 flush=True나 -u 옵션을 쓴다.\n\n~~~python\nimport os, tempfile\np = os.path.join(tempfile.mkdtemp(), \"a.txt\")\nwith open(p, \"w\", encoding=\"utf-8\", newline=\"\\r\\n\") as f:\n    print(type(f).__name__, type(f.buffer).__name__, type(f.buffer.raw).__name__)\n    # → TextIOWrapper BufferedWriter FileIO\n    f.write(\"첫줄\\n둘째\\n\")\nraw = open(p, \"rb\").read()\nprint(raw.count(b\"\\r\\n\"), len(raw))  # → 2 16   (한글 4자×3바이트 + CRLF 2쌍×2바이트)\nwith open(p, encoding=\"utf-8\") as f:      # 범용 개행: \\r\\n → \\n\n    print(repr(f.read()))  # → '첫줄\\n둘째\\n'\nwith open(p, \"rb\", buffering=0) as f:\n    print(type(f).__name__)  # → FileIO\n~~~\n\n## 3. 인코딩\n- UTF-8은 ASCII 호환·가변 길이(한글 3바이트)라 사실상 표준이다. str 길이(코드 포인트 수)와 bytes 길이는 다르다.\n- 오류 처리기: errors=\"strict\"(기본, UnicodeDecodeError) / \"replace\"(U+FFFD) / \"ignore\" / \"surrogateescape\"(디코딩 실패 바이트를 보존해 왕복 가능, 파일 이름 처리에 사용).\n- **PEP 686(3.15)**: UTF-8 모드가 기본이 되어 encoding 생략 시 로케일과 무관하게 UTF-8을 쓴다. 3.14 이하에서는 로케일 인코딩(예: Windows cp949)이라 같은 코드가 OS마다 다르게 동작했다. 되돌리기는 PYTHONUTF8=0 또는 -X utf8=0, 로케일 명시는 encoding=\"locale\"(3.10). 영향 받는 코드는 -X warn_default_encoding(PEP 597, 3.10)의 EncodingWarning으로 찾는다.\n\n~~~python\nimport io, sys\ns = \"파이썬 Py\"\nb = s.encode(\"utf-8\")\nprint(len(s), len(b))  # → 6 12   (한글 3자×3바이트 + 공백·영문 3바이트)\nbad = b[:4]                              # 한글 중간에서 잘림\ntry:\n    bad.decode(\"utf-8\")\nexcept UnicodeDecodeError as e:\n    print(e.reason)  # → unexpected end of data\nprint(bad.decode(\"utf-8\", errors=\"replace\"))  # → 파�\nprint(bad.decode(\"utf-8\", \"surrogateescape\").encode(\"utf-8\", \"surrogateescape\") == bad)  # → True\nprint(io.text_encoding(None) in (\"utf-8\", \"locale\"))  # → True\nprint(\"예:\", sys.flags.utf8_mode)  # 예: 0  (환경·로케일에 따라 다름, 3.15부터 기본 1)\n~~~\n\n## 4. 내구성: flush, fsync, 원자적 쓰기\n- write()는 파이썬 버퍼에, flush()는 커널 페이지 캐시에, os.fsync()는 저장 장치까지 내려보낸다. 크래시·정전 내구성이 필요하면 세 단계를 모두 거친다.\n- **원자적 교체**: 같은 디렉터리에 임시 파일 → 쓰기·flush·fsync → os.replace(3.3). 독자는 옛 파일이나 새 파일 전체만 본다. 쿠버네티스 ConfigMap 마운트가 심볼릭 링크 교체로 원자성을 얻는 것과 같은 발상이다.\n\n~~~python\nimport hashlib, json, mmap, os, tempfile\nfrom functools import partial\n\ndef atomic_write_json(path, obj):\n    d = os.path.dirname(path)\n    fd, tmp = tempfile.mkstemp(dir=d, prefix=\".tmp-\")\n    try:\n        with os.fdopen(fd, \"w\", encoding=\"utf-8\") as f:\n            json.dump(obj, f, ensure_ascii=False)\n            f.flush()\n            os.fsync(f.fileno())\n        os.replace(tmp, path)          # 같은 파일 시스템 내 원자적 교체\n    except BaseException:\n        os.unlink(tmp)\n        raise\n\nd = tempfile.mkdtemp()\ntarget = os.path.join(d, \"config.json\")\natomic_write_json(target, {\"replicas\": 3})\natomic_write_json(target, {\"replicas\": 5})\nprint(open(target, encoding=\"utf-8\").read(), os.listdir(d))  # → {\"replicas\": 5} ['config.json']\n\nbig = os.path.join(d, \"big.bin\")\nwith open(big, \"wb\") as f:\n    f.write(os.urandom(3_000_000) + b\"NEEDLE\")\nh = hashlib.sha256()\nwith open(big, \"rb\") as f:\n    for chunk in iter(partial(f.read, 1 << 20), b\"\"):   # 1 MiB 청크 스트리밍\n        h.update(chunk)\nwith open(big, \"rb\") as f, mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as m:\n    print(m.find(b\"NEEDLE\"), len(h.hexdigest()))  # → 3000000 64\n~~~\n\n## 5. pathlib과 임시 파일\n- pathlib(PEP 428, 3.4)은 경로를 객체로 다룬다: / 연산자 결합, suffix·stem, glob, read_text(encoding=...). 3.12 Path.walk, 3.14 Path.copy·move·info 추가.\n- tempfile: mkstemp(안전한 이름·권한 0600), NamedTemporaryFile, TemporaryDirectory. 임시 파일 이름을 직접 만드는 것은 경쟁 조건(TOCTOU)으로 위험하다.\n\n## 6. 버전별 변화·최신 동향\n- 3.10 encoding=\"locale\"과 EncodingWarning(PEP 597), 3.11 locale.getencoding(), 3.14 io.Reader·io.Writer 프로토콜, 비블로킹 스트림의 텍스트 read가 BlockingIOError 가능, pathlib 복사·이동 API.\n- 3.15: PEP 686 UTF-8 기본, Path.mkdir(parent_mode=...) 추가.\n\n> 기술사 포인트: \"Raw–Buffered–Text 3계층\"으로 open()을 분해하고 인코딩·개행·버퍼링이 각각 어느 계층의 책임인지 짚은 뒤, flush/fsync/os.replace로 내구성과 원자성을 구분해 설명하면 실무 깊이가 드러난다.",
 "sum": "open()은 FileIO(원시 시스템 콜)·Buffered(버퍼링)·TextIOWrapper(인코딩·개행) 3계층을 조립한 객체를 반환하며, 텍스트는 인코딩을 거친 str, 바이너리는 bytes다. 3.15부터 기본 인코딩이 UTF-8(PEP 686)이지만 encoding 명시가 최선이고, 내구성은 flush→fsync, 원자성은 같은 디렉터리 임시 파일 + os.replace로 확보하며 대용량은 청크·mmap으로 스트리밍한다.",
 "essay": {
  "q": "파이썬 파일 입출력에 대하여 가. io 모듈의 계층 구조와 텍스트·바이너리 모드 차이 나. 문자 인코딩 처리와 Python 3.15의 기본 인코딩 변경(PEP 686) 다. 데이터 내구성과 원자적 쓰기 기법 라. 대용량 파일 처리 전략을 설명하시오.",
  "intro": "디스크에는 bytes만 존재하며, 파이썬 io는 원시·버퍼·텍스트 계층을 조합해 성능과 편의를 제공한다.",
  "body": [
   "계층: FileIO(Raw) → Buffered(DEFAULT_BUFFER_SIZE·st_blksize) → TextIOWrapper(인코딩·범용 개행), buffering=0",
   "인코딩: UTF-8 가변 길이, errors 처리기(strict·replace·surrogateescape), 로케일 의존 문제와 PEP 686, encoding=\"locale\", EncodingWarning",
   "내구성·원자성: write→flush→fsync, 같은 디렉터리 임시 파일 + os.replace, 디렉터리 fsync",
   "대용량: 줄 스트리밍, 청크 read와 해시 update, mmap 임의 접근, pathlib·tempfile 활용"
  ],
  "concl": "입출력 버그의 대부분은 인코딩 미명시와 비원자적 쓰기에서 나오므로, encoding=\"utf-8\" 명시와 원자적 교체를 팀 코딩 표준으로 삼아야 한다.",
  "kw": [
   "TextIOWrapper",
   "BufferedWriter",
   "FileIO",
   "인코딩",
   "PEP 686",
   "UTF-8",
   "fsync",
   "os.replace",
   "mmap"
  ]
 },
 "rel": [
  "rt-serialization",
  "lc-strings",
  "lc-context"
 ]
},
{
 "id": "rt-serialization",
 "s": "rt",
 "area": "입출력·직렬화",
 "title": "직렬화와 데이터 교환",
 "kw": [
  "pickle 프로토콜",
  "__reduce__",
  "임의 코드 실행",
  "json(default/object_hook)",
  "struct",
  "csv",
  "compression.zstd(PEP 784)",
  "스키마 기반 직렬화"
 ],
 "cues": [
  [
   "pickle이 신뢰할 수 없는 데이터에 위험한 이유는?",
   "pickle은 데이터가 아니라 객체를 재구성하는 \"스택 기계 프로그램\"이다. __reduce__가 반환한 (호출 가능 객체, 인자)를 역직렬화 시 그대로 호출하므로, 공격자는 os.system 같은 임의 함수 호출을 심을 수 있다. 공식 문서도 신뢰할 수 없는 출처의 pickle을 절대 unpickle하지 말라고 경고한다."
  ],
  [
   "pickle 프로토콜 0~5의 변화와 기본값은?",
   "0: ASCII 텍스트, 1: 초기 바이너리, 2: 새 스타일 클래스 효율화(PEP 307), 3: bytes 지원(3.0), 4: 대형 객체·프레이밍(PEP 3154, 3.4), 5: 아웃 오브 밴드 버퍼로 대용량 데이터 무복사 전송(PEP 574, 3.8). 기본 프로토콜은 3.8~3.13은 4, 3.14부터 5다."
  ],
  [
   "pickle을 꼭 써야 할 때의 안전장치는?",
   "① 신뢰 경계 안(같은 서비스 내부 캐시·프로세스 간 전달)에서만 사용 ② HMAC으로 서명하고 검증 후 로드 ③ Unpickler.find_class를 재정의해 허용 목록의 클래스만 로드 ④ 저장 형식으로는 버전 간 호환이 약하므로 장기 보관·외부 교환에는 JSON·Protocol Buffers 등 스키마 있는 형식을 쓴다."
  ],
  [
   "json 모듈의 타입 매핑과 주의할 함정은?",
   "dict↔object, list/tuple→array(되돌리면 list), str, int/float, True/False/None↔true/false/null. 함정: ① dict의 int 키가 문자열 키로 바뀜 ② tuple·set·datetime·Decimal은 그대로 직렬화 불가(default= 훅 필요) ③ 기본 allow_nan=True라 NaN·Infinity를 내보내는데 이는 표준 JSON(RFC 8259)이 아님 ④ 큰 float 정밀도. 복원은 object_hook·parse_float로 맞춤."
  ],
  [
   "struct 모듈의 바이트 순서·정렬 지정자는?",
   "형식 문자열 첫 글자로 지정: @ 네이티브 순서·네이티브 크기와 정렬(기본, 패딩 생김), = 네이티브 순서·표준 크기, < 리틀 엔디언, > 빅 엔디언, ! 네트워크(빅 엔디언). 파일·네트워크 프로토콜에는 패딩 없는 <, >, !를 써야 플랫폼 독립적이다."
  ],
  [
   "스키마 기반 직렬화(Protocol Buffers 등)가 JSON보다 나은 점은?",
   "① 스키마(.proto)가 계약 역할을 해 생산자·소비자 간 타입 불일치를 컴파일 단계에서 잡음 ② 필드 번호 기반이라 필드 추가·삭제 시 하위·상위 호환 규칙이 명확 ③ 바이너리라 작고 빠름. 대신 사람이 읽기 어렵고 코드 생성 단계가 필요하다. MessagePack은 스키마 없는 바이너리 JSON에 가깝다."
  ]
 ],
 "notes": "## 1. 개념\n- 직렬화(serialization)는 메모리의 객체 그래프를 바이트열로, 역직렬화는 그 반대다. 선택 기준은 **신뢰 경계, 언어 간 호환, 스키마 진화, 크기·속도, 사람이 읽을 수 있는가**다.\n- 핵심 원칙: **역직렬화는 입력을 코드로 실행할 수 있는가?** pickle·marshal은 그렇고(또는 검증 없음), json·csv·struct는 데이터만 만든다.\n\n| 형식 | 표현력 | 언어 간 | 안전성 | 용도 |\n|---|---|---|---|---|\n| pickle | 임의 파이썬 객체 | 파이썬 전용 | 신뢰 데이터만 | 프로세스 간 전달, 내부 캐시 |\n| marshal | 코드 객체 등 제한적 | 파이썬 버전 전용 | 검증 없음 | .pyc 내부 형식(일반 용도 금지) |\n| json | dict·list·str·수·bool·null | 범용 | 안전 | API, 설정 |\n| csv | 문자열 표 | 범용 | 안전 | 표 데이터 교환 |\n| struct | 고정 레이아웃 바이너리 | C 구조체 | 안전 | 프로토콜 헤더, 바이너리 파일 |\n| Protobuf·MessagePack | 스키마/스키마리스 바이너리 | 범용 | 안전 | 서비스 간 RPC, 이벤트 |\n\n## 2. pickle: 프로토콜과 위험\n- 프로토콜: 0(ASCII) → 2(PEP 307) → 3(bytes, 3.0) → 4(대형 객체·프레이밍, PEP 3154, 3.4) → 5(아웃 오브 밴드 버퍼, PEP 574, 3.8). 기본값은 3.8~3.13이 4, **3.14부터 5**(What's New 3.14).\n- 객체는 __reduce__/__reduce_ex__가 돌려준 (callable, args)로 재구성된다. 즉 로드는 **임의 함수 호출**이다.\n\n~~~python\nimport pickle, pickletools\n\ndata = {\"ids\": list(range(5)), \"name\": \"node-1\"}\nfor proto in range(pickle.HIGHEST_PROTOCOL + 1):\n    print(proto, len(pickle.dumps(data, protocol=proto)), end=\"  \")\nprint()  # 예: 0 61  1 55  2 57  3 57  4 52  5 52  (3.13 실측, 프로토콜별 바이트 수)\nprint(pickle.DEFAULT_PROTOCOL, pickle.HIGHEST_PROTOCOL)  # → 4 5   (3.13 기준, 3.14부터 5 5)\n\nclass Evil:\n    def __reduce__(self):\n        return (print, (\"!! 역직렬화 중 임의 함수 호출됨\",))   # os.system이어도 똑같이 실행됨\n\nblob = pickle.dumps(Evil())\nops = [op.name for op, arg, pos in pickletools.genops(blob)]\nprint(\"STACK_GLOBAL\" in ops, \"REDUCE\" in ops)  # → True True\npickle.loads(blob)  # → !! 역직렬화 중 임의 함수 호출됨\n~~~\n\n~~~python\nimport builtins, hmac, hashlib, io, pickle\n\nKEY = b\"server-side-secret\"\nALLOWED = {(\"builtins\", \"dict\"), (\"builtins\", \"list\"), (\"collections\", \"OrderedDict\")}\n\nclass SafeUnpickler(pickle.Unpickler):\n    def find_class(self, module, name):        # 전역 이름 해석을 허용 목록으로 제한\n        if (module, name) in ALLOWED:\n            return super().find_class(module, name)\n        raise pickle.UnpicklingError(f\"금지된 전역: {module}.{name}\")\n\ndef dumps_signed(obj):\n    body = pickle.dumps(obj)\n    return hmac.new(KEY, body, hashlib.sha256).digest() + body\n\ndef loads_signed(blob):\n    mac, body = blob[:32], blob[32:]\n    if not hmac.compare_digest(mac, hmac.new(KEY, body, hashlib.sha256).digest()):\n        raise ValueError(\"서명 불일치\")\n    return SafeUnpickler(io.BytesIO(body)).load()\n\nprint(loads_signed(dumps_signed({\"a\": [1, 2]})))  # → {'a': [1, 2]}\ntry:\n    SafeUnpickler(io.BytesIO(pickle.dumps(print))).load()\nexcept pickle.UnpicklingError as e:\n    print(e)  # → 금지된 전역: builtins.print\ntry:\n    loads_signed(b\"\\x00\" * 32 + pickle.dumps(1))\nexcept ValueError as e:\n    print(e)  # → 서명 불일치\n~~~\n\n## 3. json: 타입 매핑과 확장 훅\n- 왕복 시 형태가 바뀌는 것들: tuple→list, int 키→str 키. 직렬화 불가 타입은 default= 함수로 변환하고, 복원은 object_hook(dict마다 호출)·parse_float(예: Decimal)로 맞춘다.\n- allow_nan=True가 기본이라 NaN·Infinity를 그대로 출력하는데 이는 RFC 8259 JSON이 아니어서 다른 언어 파서가 거부할 수 있다. 외부 API는 allow_nan=False로 막는다.\n\n~~~python\nimport json, math\nfrom datetime import date\nfrom decimal import Decimal\n\ndef default(o):\n    if isinstance(o, date):\n        return {\"__date__\": o.isoformat()}\n    if isinstance(o, Decimal):\n        return str(o)\n    raise TypeError(f\"직렬화 불가: {type(o).__name__}\")\n\ndef hook(d):\n    return date.fromisoformat(d[\"__date__\"]) if \"__date__\" in d else d\n\ndoc = {1: (1, 2), \"when\": date(2026, 12, 21), \"price\": Decimal(\"19.90\")}\ns = json.dumps(doc, default=default, ensure_ascii=False)\nprint(s)  # → {\"1\": [1, 2], \"when\": {\"__date__\": \"2026-12-21\"}, \"price\": \"19.90\"}\nback = json.loads(s, object_hook=hook)\nprint(back[\"1\"], back[\"when\"], list(back))  # → [1, 2] 2026-12-21 ['1', 'when', 'price']\nprint(json.dumps(math.nan))  # → NaN   (표준 JSON 아님)\ntry:\n    json.dumps(math.nan, allow_nan=False)\nexcept ValueError as e:\n    print(e)  # → Out of range float values are not JSON compliant: nan\n~~~\n\n## 4. struct·csv·압축\n- struct는 C 구조체 레이아웃으로 pack/unpack한다. 기본 @는 네이티브 정렬로 패딩이 생기므로 프로토콜에는 !·<·>를 쓴다. csv는 반드시 newline=\"\"로 열어 인용된 필드 안의 개행을 보존한다.\n- **compression.zstd(PEP 784, 3.14)**: Zstandard 바인딩과 compression 패키지(compression.gzip·bz2·lzma·zlib 재노출) 도입. tarfile·zipfile·shutil도 zstd 아카이브를 지원한다.\n\n~~~python\n# Python 3.14\nimport json, struct, zlib\nfrom compression import zstd\n\nhdr = struct.pack(\"!BHI\", 1, 443, 2026)        # 버전(1B)·포트(2B)·ID(4B), 네트워크 순서\nprint(hdr.hex(), struct.calcsize(\"!BHI\"), struct.calcsize(\"@BHI\"))  # → 0101bb000007ea 7 8\nprint(struct.unpack(\"!BHI\", hdr))  # → (1, 443, 2026)\n\npayload = json.dumps([{\"pod\": f\"web-{i}\", \"ready\": True} for i in range(500)]).encode()\nz = zstd.compress(payload)\nassert zstd.decompress(z) == payload\nprint(len(payload), len(z) < len(zlib.compress(payload)) * 2)  # → 17390 True\n~~~\n\n## 5. 안전한 역직렬화 원칙\n- ① 신뢰 경계 밖 데이터는 데이터 전용 형식(json 등)만 ② 스키마 검증(Pydantic·jsonschema)으로 타입·범위 확인 ③ 크기·깊이 제한(압축 폭탄, 깊은 중첩) ④ pickle·yaml.load(전체 로더)·marshal·shelve는 내부 신뢰 데이터 한정 ⑤ 장기 보관 형식은 언어·버전 중립적이고 스키마 진화 규칙이 있는 것(Protobuf 필드 번호, Avro)으로.\n\n## 6. 버전별 변화·최신 동향\n- 3.8 pickle 프로토콜 5와 기본 4, 3.14 pickle 기본 프로토콜 5·직렬화 오류에 예외 노트, python -m json 권장(json.tool 소프트 폐기), struct의 복소수 형식 F·D, compression.zstd.\n- 3.15: frozendict(PEP 814)를 marshal·pickle·json이 지원, json.load(s)의 array_hook(tuple과 조합해 불변 구조 복원), 비공개 메서드·중첩 클래스 피클링 지원.\n\n> 기술사 포인트: \"역직렬화 = 입력을 실행하는가\"라는 한 문장 기준으로 pickle과 json을 가르고, 신뢰 경계·스키마 진화·성능 세 축의 비교표로 형식 선택을 정당화한 뒤, HMAC 서명·허용 목록 find_class를 차선책으로 제시한다.",
 "sum": "pickle은 __reduce__가 돌려준 함수를 호출해 객체를 재구성하므로 신뢰할 수 없는 데이터에 쓰면 임의 코드 실행이 되며, 기본 프로토콜은 3.14부터 5다. 외부 교환에는 json(default·object_hook, allow_nan 주의)·struct(! < > 지정)·스키마 기반 형식을 쓰고, 3.14는 compression.zstd(PEP 784)를 추가했다.",
 "essay": {
  "q": "파이썬 직렬화에 대하여 가. pickle의 동작 원리와 보안 위협 나. json 모듈의 타입 매핑과 확장 방법 다. 바이너리·스키마 기반 직렬화(struct, Protocol Buffers)의 특징 라. 안전한 역직렬화 설계 원칙을 설명하시오.",
  "intro": "직렬화 형식 선택의 첫 기준은 \"역직렬화가 입력을 코드처럼 실행하는가\"와 신뢰 경계다.",
  "body": [
   "pickle: 스택 기계 opcode, __reduce__와 REDUCE, 프로토콜 0~5(3.14 기본 5), 임의 코드 실행 위험, find_class 허용 목록·HMAC",
   "json: dict/list/str/수/bool/null 매핑, tuple·int 키 변형, default·object_hook·parse_float, allow_nan과 RFC 8259",
   "바이너리·스키마: struct 바이트 순서(! < >)와 패딩, Protobuf 필드 번호와 스키마 진화, MessagePack, compression.zstd(PEP 784)",
   "안전 원칙: 데이터 전용 형식, 스키마 검증, 크기·깊이 제한, 내부 한정 pickle, 장기 보관은 언어 중립 형식"
  ],
  "concl": "pickle은 편리하지만 신뢰 경계 안의 도구로만 쓰고, 서비스 간 계약은 스키마 있는 형식으로 명시해야 보안과 호환성을 함께 얻는다.",
  "kw": [
   "pickle",
   "__reduce__",
   "임의 코드 실행",
   "프로토콜 5",
   "find_class",
   "json",
   "object_hook",
   "struct",
   "스키마 진화"
  ]
 },
 "rel": [
  "rt-io",
  "eg-security",
  "rt-multiprocessing"
 ]
}
);
