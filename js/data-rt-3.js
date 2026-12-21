/* 파이썬 코딩 코넬 노트 데이터 (rt3) — 생성 파일 */
window.TOPICS = window.TOPICS || [];
window.TOPICS.push(
{
 "id": "rt-gil",
 "s": "rt",
 "area": "동시성",
 "title": "GIL과 자유 스레드 파이썬",
 "kw": [
  "GIL",
  "switch interval",
  "참조 카운트",
  "PEP 703",
  "PEP 779",
  "바이어스드 참조 카운팅",
  "불멸 객체",
  "abi3t"
 ],
 "cues": [
  [
   "GIL이란 무엇이며 CPython이 왜 GIL을 두었는가?",
   "GIL(Global Interpreter Lock)은 한 인터프리터에서 한 번에 한 스레드만 파이썬 바이트코드를 실행하게 하는 전역 뮤텍스다. ① 모든 객체의 ob_refcnt 증감을 원자 연산 없이 안전하게 하고 ② C 확장이 내부 상태를 따로 잠그지 않아도 되게 하며 ③ 단일 스레드 성능을 지키기 위해 두었다. 언어 사양이 아니라 CPython 구현 세부다."
  ],
  [
   "GIL 빌드에서 스레드 전환은 언제 일어나는가? switch interval의 의미는?",
   "3.2의 새 GIL부터 다른 스레드가 GIL을 기다리면 sys.getswitchinterval()(기본 0.005초) 뒤 eval breaker로 실행 중인 스레드에 해제를 요청한다. 실행 중 스레드는 바이트코드 경계에서 GIL을 내려놓는다. 그 밖에 블로킹 I/O, time.sleep, 큰 데이터의 hashlib·zlib 등은 C 코드가 Py_BEGIN_ALLOW_THREADS로 스스로 GIL을 푼다."
  ],
  [
   "GIL이 있는데도 스레드가 I/O 바운드 작업에는 효과적인 이유는?",
   "스레드가 소켓·파일·sleep 같은 블로킹 호출에 들어가면 GIL을 해제하므로 대기 시간이 겹친다. 4개 스레드가 각각 0.2초 sleep하면 총 약 0.2초에 끝난다. 반면 순수 파이썬 CPU 연산은 GIL 때문에 직렬화되어 스레드를 늘려도 빨라지지 않는다."
  ],
  [
   "PEP 703 free-threaded 빌드가 GIL 없이 참조 카운트를 안전하게 처리하는 기법은?",
   "① 바이어스드 참조 카운팅: 소유 스레드는 비원자 지역 카운트, 다른 스레드는 원자적 공유 카운트 ② 불멸화: None·작은 정수·인터닝 문자열·코드 상수의 카운트를 아예 갱신 안 함 ③ 지연 참조 카운팅: 모듈·최상위 함수 등은 GC가 회수 ④ mimalloc 할당자 ⑤ 컨테이너별 락(critical section)과 낙관적 무락 읽기 ⑥ stop-the-world GC."
  ],
  [
   "free-threaded 지원은 3.13·3.14·3.15에서 각각 어떤 단계인가?",
   "3.13: PEP 703 단계 I, 실험적 빌드(python3.13t, --disable-gil). 3.14: PEP 779 수락(2025.6.16)으로 단계 II, 공식 지원이나 선택 사항, 특수화 인터프리터 활성, 단일 스레드 저하 약 5~10%. 3.15: free-threaded용 안정 ABI abi3t(PEP 803·820·793), macOS 공식 바이너리가 free-threading을 기본 설치. 기본 빌드화(단계 III)는 별도 PEP로 미정."
  ],
  [
   "free-threaded 빌드에서 GIL이 다시 켜지는 경우와 확인 방법은?",
   "Py_mod_gil 슬롯으로 GIL 불필요를 선언하지 않은 C 확장을 임포트하면 인터프리터가 경고와 함께 GIL을 다시 켠다. PYTHON_GIL=1 환경변수나 -X gil=1로 강제할 수도 있다. 빌드 지원은 sysconfig.get_config_var(\"Py_GIL_DISABLED\"), 실제 상태는 sys._is_gil_enabled()로 확인한다."
  ]
 ],
 "notes": "## 1. 개념\n- **GIL(Global Interpreter Lock)**: 한 인터프리터 안에서 한 시점에 하나의 OS 스레드만 파이썬 바이트코드를 실행하도록 하는 전역 락.\n- 언어 사양이 아니라 **CPython 구현 세부**다. Jython·IronPython에는 GIL이 없고, PyPy는 자체 GIL을 가진다.\n- 결과: 스레드는 \"동시성(concurrency)\"은 주지만 순수 파이썬 CPU 연산의 \"병렬성(parallelism)\"은 주지 못한다.\n\n## 2. 존재 이유 — 왜 하필 전역 락인가\n- **참조 카운트 보호**: 모든 PyObject의 ob_refcnt는 대입·호출·반환마다 증감한다. 이를 원자 연산이나 객체별 락으로 보호하면 단일 스레드가 크게 느려진다. 전역 락 하나면 증감은 평범한 정수 연산으로 충분하다.\n- **C 확장 단순화**: 확장 작성자는 \"GIL을 쥔 동안에는 아무도 내 객체를 건드리지 않는다\"고 가정할 수 있었다. 수천 개 C 확장 생태계가 이 가정 위에 서 있다.\n- **내장 자료구조 일관성**: list.append·dict 갱신이 사실상 원자적으로 보였다(언어 보장은 아님).\n\n## 3. 동작 원리 (GIL 빌드)\n- 3.2부터의 \"새 GIL\": 대기 스레드가 생기면 **switch interval**(sys.getswitchinterval(), 기본 0.005초) 뒤 실행 중인 스레드에 eval breaker로 해제를 요청한다. 실행 중 스레드는 바이트코드 경계에서 GIL을 넘긴다.\n- **자발적 해제**: 블로킹 I/O, time.sleep, select, 큰 버퍼의 hashlib·zlib, NumPy 일부 연산처럼 C 코드가 Py_BEGIN_ALLOW_THREADS로 GIL을 푼다.\n\n| 작업 유형 | GIL 빌드에서 스레드 효과 | 이유 |\n|---|---|---|\n| 네트워크·디스크 I/O | 좋음(대기 시간 중첩) | 블로킹 호출 중 GIL 해제 |\n| 순수 파이썬 CPU 루프 | 없음 또는 손해 | 바이트코드 실행이 직렬화 + 전환 비용 |\n| GIL을 푸는 C 연산(NumPy·hashlib) | 좋음 | C 코드 구간이 병렬 실행 |\n| free-threaded 빌드의 CPU 루프 | 코어 수만큼 확장 가능 | 바이트코드 실행 자체가 병렬 |\n\n~~~python\nimport sys, time, threading\n\ndef cpu(n=1_500_000):\n    s = 0\n    for i in range(n):\n        s += i * i\n    return s\n\ndef timed(target, k=4):\n    ts = [threading.Thread(target=target) for _ in range(k)]\n    t = time.perf_counter()\n    for x in ts: x.start()\n    for x in ts: x.join()\n    return time.perf_counter() - t\n\nprint(sys._is_gil_enabled(), sys.getswitchinterval())   # True 0.005\nt = time.perf_counter(); [cpu() for _ in range(4)]; seq = time.perf_counter() - t\nthr = timed(cpu)\nio = timed(lambda: time.sleep(0.2))\nprint(f\"CPU 순차 {seq:.2f}s / 스레드4 {thr:.2f}s\")    # 예: CPU 순차 0.21s / 스레드4 0.22s\nprint(f\"sleep 0.2s x4 스레드 = {io:.2f}s\")             # 예: sleep 0.2s x4 스레드 = 0.20s\nassert thr > seq * 0.6        # GIL 때문에 CPU 작업은 빨라지지 않는다\nassert io < 0.5               # sleep은 GIL을 풀어서 겹친다\n~~~\n\n## 4. free-threaded 빌드(PEP 703)의 내부\n| 기법 | 해결하는 문제 |\n|---|---|\n| 바이어스드 참조 카운팅 | 소유 스레드는 비원자 지역 카운트, 다른 스레드만 원자 연산 → 대부분의 증감이 싸다 |\n| 불멸 객체(PEP 683, 3.12) | None·True·작은 정수·코드 상수는 카운트 갱신 자체를 생략 → 경합 제거 |\n| 지연 참조 카운팅 | 모듈·최상위 함수·디스크립터 등 자주 공유되는 객체는 GC가 회수 |\n| mimalloc | 스레드 안전하지 않은 pymalloc 대체 |\n| 컨테이너별 락·critical section | dict·list·set 내부 일관성. 중첩 시 락을 풀어 교착 회피 |\n| 낙관적 무락 읽기·QSBR | list·dict 조회는 락 없이 시도, 해제는 안전 지점까지 지연 |\n| stop-the-world GC | 순환 수집 중 다른 스레드 정지 |\n\n~~~python\n# Python 3.14t\nimport sys, sysconfig, time, threading\n\nprint(sysconfig.get_config_var(\"Py_GIL_DISABLED\"), sys._is_gil_enabled())  # 1 False\nprint(sys._is_immortal(None), sys.getrefcount(None))   # True 3221225472  (CPython 구현 세부)\n\ndef cpu(n=1_500_000):\n    s = 0\n    for i in range(n):\n        s += i * i\n    return s\n\nt = time.perf_counter(); [cpu() for _ in range(4)]; seq = time.perf_counter() - t\nts = [threading.Thread(target=cpu) for _ in range(4)]\nt = time.perf_counter()\nfor x in ts: x.start()\nfor x in ts: x.join()\npar = time.perf_counter() - t\nprint(f\"속도 향상 {seq / par:.1f}배\")   # 예: 속도 향상 2.9배 (이 컨테이너 4코어에서 실측)\nassert seq / par > 1.1\n~~~\n- 메모리 비용(HOWTO 기준): 비 GC 객체 헤더가 커져 AMD64에서 None이 16→32바이트, 인터닝 문자열이 모두 불멸, QSBR·mimalloc 때문에 RSS가 늦게 줄어든다.\n- 함정: GIL이 없어도 dict·list의 **단일 연산**은 내부 락으로 일관되지만, \"읽고-계산하고-쓰기\"는 여전히 경쟁 조건이다. 같은 이터레이터를 여러 스레드가 소비하면 중복·누락이 생길 수 있다.\n\n## 5. 생태계 호환성\n- C 확장은 Py_mod_gil 슬롯으로 \"GIL 불필요\"를 선언해야 한다. 선언 없는 확장을 임포트하면 **경고와 함께 GIL이 다시 켜진다**.\n- 강제 제어: PYTHON_GIL 환경변수 또는 -X gil 옵션.\n\n~~~bash\nPYTHON_GIL=0 python3.14t app.py          # 미지원 확장이 있어도 GIL 끈 채 실행(위험 감수)\npython3.14t -X gil=1 -c \"import sys; print(sys._is_gil_enabled())\"   # True\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.2: 새 GIL(switch interval). 3.12: PEP 683 불멸 객체, PEP 684 인터프리터별 GIL.\n- 3.13: PEP 703 단계 I, 실험적 free-threaded 빌드(--disable-gil, 실행 파일 이름 뒤 t). 공식 macOS·Windows 설치 프로그램에서 선택 설치.\n- 3.14: PEP 779(2025.6.16 수락) 단계 II = 공식 지원·선택 사항. 특수화 인터프리터(PEP 659) 활성화, 단일 스레드 저하 약 5~10%(What's New), pyperformance 평균 macOS aarch64 약 1%~x86-64 Linux 약 8%(HOWTO). thread_inherit_context·context_aware_warnings 플래그가 free-threaded 빌드에서 기본 켜짐.\n- 3.15: free-threaded용 안정 ABI **abi3t**(PEP 803·820·793)로 확장 하나의 휠이 여러 버전 t 빌드에서 동작, macOS 공식 바이너리가 free-threading 기본 설치.\n- 단계 III(기본 빌드화)는 커뮤니티 지지와 이득 입증 후 별도 PEP로 결정 예정.\n\n> 기술사 포인트: \"GIL = 참조 카운트를 싸게 지키기 위한 설계 절충\"으로 정의하고, 비용(CPU 병렬성 상실) → 회피책(멀티프로세싱·C 확장 해제·서브인터프리터) → 근본 해법(PEP 703의 6가지 기법) → 단계적 전환(3.13 실험→3.14 공식→3.15 abi3t) 순으로 쓰면 깊이가 드러난다.",
 "sum": "GIL은 참조 카운트와 C 확장을 단순하게 보호하려는 CPython의 전역 락으로, I/O 바운드 스레드는 살리지만 순수 파이썬 CPU 병렬성을 막는다. PEP 703은 바이어스드 참조 카운팅·불멸화·객체별 락 등으로 GIL 없는 빌드를 만들었고, 3.13 실험 → 3.14 공식 지원(PEP 779) → 3.15 abi3t로 생태계 전환이 진행 중이다.",
 "essay": {
  "q": "CPython의 GIL(Global Interpreter Lock)에 대하여 가. 정의와 존재 이유 나. GIL 빌드에서의 스레드 전환 메커니즘과 작업 유형별 영향 다. PEP 703 free-threaded 빌드의 핵심 기법과 3.13~3.15 전환 단계 및 도입 시 고려사항을 설명하시오.",
  "intro": "GIL은 언어 사양이 아닌 CPython 구현 세부로, 단일 스레드 성능과 C 확장 생태계를 위해 CPU 병렬성을 포기한 설계 절충이다.",
  "body": [
   "정의와 존재 이유: 참조 카운트 비원자 증감 보호, C 확장 단순화, 내장 자료구조 일관성",
   "전환 메커니즘: switch interval 5ms·eval breaker, 블로킹 I/O와 C 확장의 자발적 해제, I/O·CPU 바운드별 효과 비교표",
   "PEP 703 기법: 바이어스드 참조 카운팅, 불멸화, 지연 참조 카운팅, mimalloc, 컨테이너별 락·QSBR, stop-the-world GC",
   "전환 단계와 고려사항: 3.13 실험, 3.14 PEP 779 공식 지원(5~10% 저하), 3.15 abi3t, 확장 임포트 시 GIL 재활성, 메모리 증가, 경쟁 조건은 여전함"
  ],
  "concl": "free-threading은 GIL을 \"없애는\" 것이 아니라 동기화 책임을 애플리케이션으로 옮기는 것이므로, 측정과 의존성 호환성 점검을 거쳐 CPU 바운드 스레드 워크로드부터 선별 도입해야 한다.",
  "kw": [
   "GIL",
   "참조 카운트",
   "switch interval",
   "I/O 바운드",
   "PEP 703",
   "바이어스드 참조 카운팅",
   "불멸",
   "PEP 779",
   "abi3t"
  ]
 },
 "rel": [
  "rt-threading",
  "rt-memory",
  "rt-interpreters"
 ]
},
{
 "id": "rt-threading",
 "s": "rt",
 "area": "동시성",
 "title": "스레딩과 동기화",
 "kw": [
  "threading.Thread",
  "경쟁 조건",
  "Lock",
  "RLock",
  "Condition",
  "queue.Queue",
  "교착상태",
  "contextvars"
 ],
 "cues": [
  [
   "GIL이 있는데 counter += 1이 스레드 안전하지 않은 이유는?",
   "counter += 1은 LOAD_GLOBAL → BINARY_OP → STORE_GLOBAL 등 여러 바이트코드로 나뉘고, GIL은 바이트코드 경계에서 다른 스레드로 넘어갈 수 있다. 두 스레드가 같은 값을 읽고 각자 1을 더해 쓰면 갱신 하나가 사라진다. GIL은 인터프리터 내부를 지킬 뿐 사용자 코드의 원자성을 보장하지 않는다."
  ],
  [
   "Lock과 RLock의 차이, 그리고 언제 RLock을 쓰는가?",
   "Lock은 소유자 개념이 없어 같은 스레드가 다시 acquire하면 스스로 교착된다. RLock은 소유 스레드와 재진입 횟수를 기록해 같은 스레드의 중첩 획득을 허용하고, 획득 횟수만큼 release해야 풀린다. 락을 잡은 메서드가 같은 락을 잡는 다른 메서드를 호출하는 구조에서 쓴다."
  ],
  [
   "Condition·Event·Semaphore·Barrier는 각각 어떤 조정 문제를 푸는가?",
   "Condition: 락 + 대기열, 술어가 참이 될 때까지 wait(while 루프로 재확인), notify로 깨움. Event: 일회성 신호 플래그(set/wait). Semaphore: 동시 접근 개수 N 제한(BoundedSemaphore는 초과 release 검출). Barrier: N개 스레드가 모두 도착할 때까지 대기 후 함께 진행."
  ],
  [
   "queue.Queue 기반 생산자-소비자 패턴의 장점과 종료 처리 방법은?",
   "Queue는 내부에 락과 Condition을 갖춰 공유 상태 없이 데이터를 넘기며, maxsize로 배압을 건다. 종료는 ① 소비자 수만큼 센티널(None) 넣기 ② task_done·join으로 완료 대기 ③ 3.13의 Queue.shutdown()으로 put을 막고 남은 항목을 소진한 뒤 get이 queue.ShutDown을 던지게 하는 방법이 있다."
  ],
  [
   "교착상태의 4가지 조건과 파이썬에서의 예방책은?",
   "상호 배제·점유와 대기·비선점·순환 대기. 예방: ① 모든 스레드가 같은 순서로 락 획득(순환 대기 제거) ② acquire(timeout=...)으로 실패 시 물러나기 ③ with 문으로 반드시 해제 ④ 락 범위 최소화 ⑤ 공유 상태 대신 Queue로 메시지 전달."
  ],
  [
   "threading.local과 contextvars의 차이, free-threaded 3.14에서 바뀐 점은?",
   "threading.local은 스레드마다 별도 속성 공간을 준다. contextvars는 스레드와 asyncio 태스크 모두에서 실행 문맥별 값을 준다(태스크 생성 시 문맥 복사). 3.14 free-threaded 빌드는 thread_inherit_context가 기본 켜져 Thread.start() 호출자의 문맥 복사본으로 스레드가 시작한다(GIL 빌드 기본은 빈 문맥)."
  ]
 ],
 "notes": "## 1. 개념\n- **threading.Thread**: OS 네이티브 스레드(POSIX pthread, Windows 스레드)를 감싼 객체. start()로 시작, join()으로 종료 대기.\n- 같은 프로세스의 메모리를 공유하므로 데이터 전달이 싸지만, 그만큼 **공유 가변 상태 보호** 책임이 생긴다.\n- **데몬 스레드**(daemon=True): 주 스레드가 끝나면 정리 없이 강제 종료된다. finally·파일 flush가 실행되지 않을 수 있으므로 상태를 쓰는 작업에는 쓰지 않는다.\n\n## 2. 경쟁 조건 — GIL은 원자성을 보장하지 않는다\n- counter += 1은 \"읽기 → 더하기 → 쓰기\" 여러 바이트코드다. GIL은 바이트코드 경계에서 넘어갈 수 있으므로 갱신이 유실된다.\n- 아래 예는 time.sleep(0)으로 경쟁 창을 일부러 넓혀 유실을 확실히 재현한다.\n\n~~~python\nimport dis, threading, time\n\ndef inc():\n    global counter\n    counter += 1\nprint([i.opname for i in dis.get_instructions(inc)][1:5])\n# → ['LOAD_GLOBAL', 'LOAD_CONST', 'BINARY_OP', 'STORE_GLOBAL']  (3.13 기준)\n\ncounter = 0\nlock = threading.Lock()\n\ndef unsafe(n):\n    global counter\n    for _ in range(n):\n        tmp = counter          # 읽기\n        time.sleep(0)          # 전환 유도(경쟁 창을 넓힘)\n        counter = tmp + 1      # 쓰기\n\ndef safe(n):\n    global counter\n    for _ in range(n):\n        with lock:             # 임계 구역\n            tmp = counter\n            time.sleep(0)\n            counter = tmp + 1\n\nfor fn in (unsafe, safe):\n    counter = 0\n    ts = [threading.Thread(target=fn, args=(200,)) for _ in range(4)]\n    for t in ts: t.start()\n    for t in ts: t.join()\n    print(fn.__name__, counter)   # 예: unsafe 213 / safe 800\n    assert (counter < 800) if fn is unsafe else (counter == 800)\n~~~\n\n## 3. 동기화 프리미티브 비교\n| 프리미티브 | 핵심 동작 | 대표 용도 | 함정 |\n|---|---|---|---|\n| Lock | 상호 배제, 소유자 없음 | 임계 구역 | 같은 스레드 재획득 시 자기 교착 |\n| RLock | 소유 스레드·횟수 기록 | 재귀·중첩 메서드 | 획득 횟수만큼 release |\n| Condition | 락 + 대기열 | 상태 변화 대기 | wait는 while 술어 재확인(가짜 깨움) |\n| Semaphore | 카운터 N | 동시 접속 수 제한 | BoundedSemaphore로 과잉 release 검출 |\n| Event | 일회성 플래그 | 시작·종료 신호 | clear 타이밍 경쟁 |\n| Barrier | N개 도착 시 일제 출발 | 단계별 병렬 계산 | 하나가 죽으면 BrokenBarrierError |\n| queue.Queue | 락+Condition 내장 FIFO | 생산자-소비자 | 종료 신호 설계 필요 |\n\n~~~python\nimport queue, threading\n\nq = queue.Queue(maxsize=4)        # maxsize = 배압(생산자가 너무 앞서가지 않게)\nresults, rlock = [], threading.Lock()\n\ndef producer():\n    for i in range(1, 21):\n        q.put(i)                  # 가득 차면 블록\n    q.shutdown()                  # 3.13+: 이후 put 금지, 남은 항목 소진 뒤 get이 ShutDown\n\ndef consumer():\n    while True:\n        try:\n            item = q.get()\n        except queue.ShutDown:\n            return\n        with rlock:\n            results.append(item * item)\n\nts = [threading.Thread(target=producer)] + [threading.Thread(target=consumer) for _ in range(3)]\nfor t in ts: t.start()\nfor t in ts: t.join()\nprint(len(results), sum(results))   # → 20 2870\n~~~\n\n## 4. 교착상태와 예방\n- 4조건: 상호 배제, 점유와 대기, 비선점, 순환 대기 → 하나라도 깨면 예방된다.\n- ① 락 획득 순서 전역 고정(순환 대기 제거) ② acquire(timeout=...)으로 물러나기 ③ with 문으로 해제 보장 ④ 락 안에서 I/O·콜백 호출 금지 ⑤ 공유 대신 메시지 전달.\n\n~~~python\nimport threading, contextvars\n\nlock, rlock = threading.Lock(), threading.RLock()\nwith lock:\n    print(\"Lock 재획득:\", lock.acquire(timeout=0.1))     # → Lock 재획득: False (자기 교착 대신 실패)\nwith rlock:\n    print(\"RLock 재획득:\", rlock.acquire(timeout=0.1))   # → RLock 재획득: True\n    rlock.release()\n\nlocal = threading.local()\nreq_id = contextvars.ContextVar(\"req_id\", default=\"-\")\nout = {}\n\ndef handler(name):\n    local.user = name                 # 스레드마다 별도 속성 공간\n    out[name] = (local.user, req_id.get())\n\nreq_id.set(\"main-42\")\nts = [threading.Thread(target=handler, args=(n,)) for n in (\"a\", \"b\")]\nfor t in ts: t.start()\nfor t in ts: t.join()\nprint(sorted(out.items()))   # → [('a', ('a', '-')), ('b', ('b', '-'))]  GIL 빌드: 빈 문맥으로 시작\nprint(hasattr(local, \"user\"))  # → False (주 스레드에는 값 없음)\n~~~\n\n## 5. free-threaded 환경에서 달라지는 점\n- \"우연히 원자적이던\" 코드(list.append 후 len 검사 등 복합 연산)가 진짜 병렬 실행에서 깨지기 쉬워진다. 단일 내장 연산은 객체별 락으로 일관되지만 복합 연산은 Lock이 필요하다.\n- 3.14 free-threaded 빌드는 **thread_inherit_context**가 기본 켜져, 위 예제의 req_id가 스레드에서 \"main-42\"로 보인다. context_aware_warnings도 기본 켜져 warnings.catch_warnings가 스레드 안전해진다.\n- 공유 이터레이터 소비는 안전하지 않다 → 3.15의 threading.serialize_iterator·synchronized_iterator·concurrent_tee.\n\n~~~python\n# Python 3.15\nimport threading\n\ndef gen():\n    for i in range(1000):\n        yield i\n\nit = threading.serialize_iterator(gen())   # __next__를 락으로 직렬화\nseen, lock = [], threading.Lock()\n\ndef worker():\n    for x in it:\n        with lock:\n            seen.append(x)\n\nts = [threading.Thread(target=worker) for _ in range(4)]\nfor t in ts: t.start()\nfor t in ts: t.join()\nprint(len(seen), sorted(seen) == list(range(1000)))   # → 1000 True\n~~~\n\n## 6. 버전별 변화·최신 동향\n- 3.13: queue.Queue.shutdown()(asyncio.Queue도). 3.14: Thread.start()가 OS 스레드 이름을 Thread.name으로 설정, free-threaded 빌드의 문맥 상속·경고 문맥화.\n- 3.15: threading.serialize_iterator, synchronized_iterator(), concurrent_tee() 추가(gh-124397).\n\n> 기술사 포인트: \"GIL ≠ 스레드 안전\"을 바이트코드 분해로 증명하고, 프리미티브 비교표 → 교착 4조건과 예방 → Queue 기반 메시지 전달 권장 → free-threading 시대의 복합 연산 보호 순서로 쓰면 설계 판단이 드러난다.",
 "sum": "GIL이 있어도 counter += 1 같은 복합 연산은 여러 바이트코드라 경쟁 조건이 생기므로 Lock 등으로 임계 구역을 보호해야 한다. Lock·RLock·Condition·Semaphore·Event·Barrier는 각자 다른 조정 문제를 풀며, 공유 상태보다 queue.Queue 메시지 전달과 고정된 락 순서가 교착을 줄인다. free-threaded 빌드에서는 숨어 있던 경쟁 조건이 드러나기 쉽다.",
 "essay": {
  "q": "파이썬 threading 기반 동시성 프로그래밍에 대하여 가. GIL이 있어도 경쟁 조건이 발생하는 원리 나. 주요 동기화 프리미티브의 비교와 생산자-소비자 패턴 설계 다. 교착상태 예방 전략과 free-threaded 빌드에서의 변화를 설명하시오.",
  "intro": "스레드는 메모리를 공유해 전달 비용이 낮은 대신 공유 가변 상태 보호 책임을 개발자에게 지운다.",
  "body": [
   "경쟁 조건 원리: += 의 바이트코드 분해, GIL은 바이트코드 경계 전환, 갱신 유실 사례",
   "동기화 프리미티브 비교: Lock·RLock·Condition·Semaphore·Event·Barrier 표, queue.Queue와 maxsize 배압, 종료(센티널·shutdown)",
   "교착상태 예방: 4조건, 락 순서 고정, acquire timeout, with 문, 락 범위 최소화, 메시지 전달",
   "free-threaded 변화: 복합 연산 경쟁 노출, thread_inherit_context, 공유 이터레이터와 3.15 serialize_iterator"
  ],
  "concl": "락을 잘 쓰는 것보다 공유 상태를 줄이는 설계(불변 데이터·Queue·스레드 국소 상태)가 정답이며, free-threading 도입 전 경쟁 조건 테스트를 강화해야 한다.",
  "kw": [
   "경쟁 조건",
   "바이트코드",
   "Lock",
   "RLock",
   "Condition",
   "queue.Queue",
   "교착상태",
   "락 순서",
   "contextvars"
  ]
 },
 "rel": [
  "rt-gil",
  "rt-asyncio",
  "rt-concurrency-choice"
 ]
},
{
 "id": "rt-multiprocessing",
 "s": "rt",
 "area": "동시성",
 "title": "멀티프로세싱과 concurrent.futures",
 "kw": [
  "multiprocessing",
  "fork",
  "spawn",
  "forkserver",
  "pickle",
  "shared_memory",
  "ProcessPoolExecutor",
  "Future"
 ],
 "cues": [
  [
   "멀티프로세싱이 GIL 문제를 우회하는 원리와 대가는?",
   "프로세스마다 별도 인터프리터와 GIL을 가지므로 CPU 바운드 작업이 코어 수만큼 병렬 실행된다. 대가는 ① 프로세스 생성 비용 ② 인자·결과의 pickle 직렬화와 IPC 복사 비용 ③ 프로세스별 메모리 중복 ④ 공유 상태가 기본적으로 없음이다."
  ],
  [
   "fork·spawn·forkserver 시작 방식의 차이와 3.14의 기본값 변화는?",
   "fork: 부모 메모리를 copy-on-write로 복제, 빠르지만 스레드가 있는 부모에서 락 상태까지 복제되어 교착 위험. spawn: 새 인터프리터를 띄워 __main__ 모듈을 다시 임포트, 느리지만 안전. forkserver: 깨끗한 서버 프로세스를 먼저 띄우고 그것을 fork. 3.14부터 macOS 외 POSIX 기본이 fork에서 forkserver로 바뀌었고(ProcessPoolExecutor 포함), Windows·macOS는 spawn 유지."
  ],
  [
   "if __name__ == \"__main__\": 가드가 왜 필요한가?",
   "spawn·forkserver는 자식이 부모의 메인 모듈을 다시 임포트해 함수 정의를 찾는다. 가드가 없으면 자식도 최상위의 프로세스 생성 코드를 실행해 무한 생성되거나 RuntimeError가 난다. 3.14부터 Linux 기본이 forkserver이므로 fork 시절 가드 없이 돌던 코드가 깨질 수 있다."
  ],
  [
   "pickle 직렬화가 멀티프로세싱 설계에 주는 제약은?",
   "자식에 보내는 함수와 인자, 돌려받는 결과는 pickle 가능해야 한다. lambda·지역 함수·열린 파일·락·소켓은 보낼 수 없다(함수는 모듈 경로로 참조되어 전달). 큰 데이터를 매번 보내면 직렬화 비용이 계산 이득을 잠식하므로 작업 단위를 크게(chunksize) 하거나 shared_memory를 쓴다."
  ],
  [
   "프로세스 간 데이터 공유 수단(Queue·Pipe·Value/Array·shared_memory·Manager)을 비교하라.",
   "Queue: 다중 생산자·소비자, pickle 복사. Pipe: 두 끝점 양방향, 가장 단순·빠름. Value/Array: ctypes 공유 메모리 + 선택적 락. shared_memory(3.8): 이름 있는 공유 메모리 블록을 복사 없이 매핑, NumPy 배열과 궁합, close·unlink 책임. Manager: 서버 프로세스가 dict·list 프록시 제공, 유연하지만 느림."
  ],
  [
   "concurrent.futures의 Executor·Future 모델과 as_completed의 용도는?",
   "Executor는 submit(fn, *args)으로 Future를 반환하고 map으로 일괄 실행하는 공통 인터페이스로, ThreadPoolExecutor·ProcessPoolExecutor(3.14부터 InterpreterPoolExecutor)를 코드 변경 없이 교체할 수 있다. Future는 result(timeout)·exception()·add_done_callback을 제공한다. as_completed는 끝난 순서대로 Future를 내줘 빠른 결과부터 처리하게 한다."
  ]
 ],
 "notes": "## 1. 개념\n- **프로세스 기반 병렬성**: 프로세스마다 독립 주소 공간·인터프리터·GIL을 가지므로 순수 파이썬 CPU 작업이 코어 수만큼 병렬로 돈다.\n- 대가: 생성 비용, 메모리 중복, 그리고 모든 데이터 교환이 **pickle 직렬화 + IPC 복사**를 거친다는 점.\n- 두 층의 API: 저수준 **multiprocessing**(Process·Pool·Queue·Pipe·공유 메모리)과 고수준 **concurrent.futures**(Executor·Future).\n\n## 2. 시작 방식 — 가장 중요한 설계 결정\n| 방식 | 동작 | 장점 | 단점 | 기본값 |\n|---|---|---|---|---|\n| fork | 부모를 copy-on-write로 복제 | 가장 빠름, 상태 상속 | 스레드 있는 부모에서 락까지 복제 → 교착, macOS에서 불안정 | 3.13까지 Linux |\n| spawn | 새 인터프리터가 __main__ 재임포트 | 깨끗·이식성 | 느림, pickle 가능한 것만 전달 | Windows·macOS(3.8+) |\n| forkserver | 단일 스레드 서버를 먼저 띄워 거기서 fork | fork 속도 + 안전성 | 서버 기동 비용, POSIX만 | 3.14+ macOS 외 POSIX |\n\n- 3.14는 forkserver 제어 소켓에 인증도 추가했다. fork가 꼭 필요하면 multiprocessing.get_context(\"fork\")를 명시해 mp_context로 넘긴다.\n- **if __name__ == \"__main__\":** 가드는 spawn·forkserver에서 필수다. 자식이 메인 모듈을 다시 임포트하기 때문이다.\n\n~~~python\nimport multiprocessing as mp\nfrom concurrent.futures import ProcessPoolExecutor, as_completed\n\ndef cpu(n):\n    return sum(i * i for i in range(n))\n\nif __name__ == \"__main__\":\n    print(mp.get_start_method(), mp.get_all_start_methods())\n    # → fork ['fork', 'spawn', 'forkserver']   (3.13 Linux 기준)\n    ctx = mp.get_context(\"spawn\")             # 방식을 명시하면 버전·OS 차이에 안전\n    with ProcessPoolExecutor(max_workers=4, mp_context=ctx) as ex:\n        futs = {ex.submit(cpu, n): n for n in (10_000, 200_000, 50_000)}\n        for f in as_completed(futs):          # 끝난 순서대로\n            print(futs[f], f.result() > 0)    # 예: 10000 True ... (순서는 실행마다 다름)\n        print(list(ex.map(cpu, range(5))))    # → [0, 0, 1, 5, 14]\n~~~\n\n## 3. pickle 직렬화와 격리\n- 함수는 \"모듈 경로 + 이름\"으로 pickle된다 → lambda·지역 함수·클로저는 보낼 수 없다.\n- 자식에서 바꾼 전역 변수는 부모에 반영되지 않는다(주소 공간이 다름).\n- 큰 인자를 반복 전송하면 직렬화가 계산보다 비싸질 수 있다 → map의 chunksize를 키우거나 공유 메모리 사용.\n\n~~~python\n# Python 3.14\nimport multiprocessing as mp, pickle\n\ndata = []\n\ndef child_append():\n    data.append(\"child\")             # 자식 주소 공간에서만 바뀐다\n\nif __name__ == \"__main__\":\n    print(mp.get_start_method())      # → forkserver   (3.14, Linux)\n    p = mp.Process(target=child_append)\n    p.start(); p.join()\n    print(data, p.exitcode)           # → [] 0   (부모는 그대로)\n    try:\n        pickle.dumps(lambda x: x)\n    except Exception as e:\n        print(type(e).__name__)       # → PicklingError\n    print(len(pickle.dumps(list(range(100_000)))))   # → 368931 (보낼 때마다 이 바이트를 복사)\n~~~\n\n## 4. 공유 수단\n| 수단 | 복사 여부 | 특징 |\n|---|---|---|\n| Queue | pickle 복사 | 다중 생산자·소비자, 내부 피더 스레드 |\n| Pipe | pickle 복사 | 두 끝점, 가장 가벼움 |\n| Value·Array | 공유(ctypes) | 단순 수치, lock 옵션 |\n| shared_memory(3.8+) | 무복사 매핑 | 이름으로 접근, NumPy 버퍼와 결합, close·unlink 필수 |\n| Manager | 프록시 경유 | dict·list 등 유연, 서버 왕복으로 느림 |\n\n~~~python\nimport multiprocessing as mp\nfrom multiprocessing import shared_memory\n\ndef fill(name, conn):\n    shm = shared_memory.SharedMemory(name=name)    # 같은 블록을 이름으로 연결\n    shm.buf[:5] = b\"HELLO\"                          # 복사 없이 직접 쓰기\n    shm.close()\n    conn.send(\"done\")                               # Pipe로 완료 통지\n    conn.close()\n\nif __name__ == \"__main__\":\n    ctx = mp.get_context(\"spawn\")\n    shm = shared_memory.SharedMemory(create=True, size=16)\n    parent, child = ctx.Pipe()\n    p = ctx.Process(target=fill, args=(shm.name, child))\n    p.start()\n    print(parent.recv(), bytes(shm.buf[:5]))        # → done b'HELLO'\n    p.join()\n    shm.close(); shm.unlink()                       # 생성자가 unlink 책임\n~~~\n\n## 5. concurrent.futures 설계 판단\n- Executor 인터페이스 하나로 ThreadPoolExecutor ↔ ProcessPoolExecutor ↔ InterpreterPoolExecutor(3.14)를 교체할 수 있어 \"측정 후 실행기 교체\"가 쉽다.\n- ProcessPoolExecutor는 워커 하나가 비정상 종료하면 풀 전체가 BrokenProcessPool이 된다 → 작업을 멱등하게 설계.\n- with 블록 종료는 shutdown(wait=True). 3.9부터 cancel_futures=True로 대기 작업 취소.\n\n## 6. 버전별 변화·최신 동향\n- 3.8: shared_memory, macOS 기본 spawn. 3.12: 스레드가 있는 프로세스에서 fork 시 DeprecationWarning.\n- 3.14: macOS 외 POSIX 기본 forkserver, ProcessPoolExecutor.terminate_workers()·kill_workers(), Executor.map의 buffersize, Process.interrupt()(SIGINT), Manager의 set 지원.\n- 3.15: ProcessPoolExecutor에서 자식이 비정상 종료하면 트레이스백에 PID와 종료 코드 표시(gh-139486).\n\n> 기술사 포인트: 시작 방식 3종 비교표와 3.14 기본값 변경(교착 위험 회피 이유)을 반드시 쓰고, \"직렬화 비용 < 계산 이득\"일 때만 프로세스 병렬화가 이득이라는 정량 판단(작업 단위·chunksize·shared_memory)을 제시하라.",
 "sum": "멀티프로세싱은 프로세스마다 GIL을 따로 두어 CPU 병렬성을 얻지만, 생성 비용과 pickle 직렬화·IPC 복사 비용을 치른다. 시작 방식은 fork·spawn·forkserver가 있고 3.14부터 macOS 외 POSIX 기본이 forkserver로 바뀌어 __main__ 가드와 pickle 가능성이 더 중요해졌다. concurrent.futures의 Executor·Future는 스레드·프로세스·인터프리터 풀을 같은 인터페이스로 교체하게 해 준다.",
 "essay": {
  "q": "파이썬 멀티프로세싱에 대하여 가. 프로세스 기반 병렬성의 원리와 비용 나. 시작 방식(fork·spawn·forkserver) 비교와 3.14 기본값 변경의 배경 다. 프로세스 간 데이터 공유 방식과 concurrent.futures 기반 설계 시 고려사항을 설명하시오.",
  "intro": "멀티프로세싱은 GIL을 제거하지 않고 GIL의 범위를 프로세스 단위로 나누어 CPU 병렬성을 얻는 전통적 해법이다.",
  "body": [
   "원리와 비용: 독립 인터프리터·GIL, 생성 비용, 메모리 중복, pickle 직렬화·IPC 복사",
   "시작 방식 비교: fork(COW, 스레드 교착 위험), spawn(재임포트, __main__ 가드), forkserver(3.14 macOS 외 POSIX 기본), get_context로 명시",
   "데이터 공유: Queue·Pipe·Value/Array·shared_memory·Manager의 복사 여부와 성능 비교",
   "concurrent.futures 설계: Executor 교체 가능성, Future·as_completed, BrokenProcessPool과 멱등성, chunksize·buffersize"
  ],
  "concl": "프로세스 병렬화는 직렬화 비용보다 계산량이 클 때만 이득이므로 작업 단위를 크게 잡고 시작 방식을 명시하는 것이 이식성과 안정성의 핵심이다.",
  "kw": [
   "프로세스",
   "pickle",
   "fork",
   "spawn",
   "forkserver",
   "__main__",
   "shared_memory",
   "ProcessPoolExecutor",
   "as_completed"
  ]
 },
 "rel": [
  "rt-gil",
  "rt-serialization",
  "rt-concurrency-choice"
 ]
},
{
 "id": "rt-asyncio",
 "s": "rt",
 "area": "동시성",
 "title": "asyncio와 비동기 프로그래밍",
 "kw": [
  "이벤트 루프",
  "코루틴",
  "async/await",
  "Task",
  "TaskGroup",
  "asyncio.timeout",
  "to_thread",
  "취소"
 ],
 "cues": [
  [
   "asyncio의 협력적 멀티태스킹은 스레드의 선점형과 어떻게 다른가?",
   "단일 스레드의 이벤트 루프가 준비된 콜백·태스크를 차례로 실행하고, 코루틴은 await 지점에서만 제어를 자발적으로 넘긴다. 전환 지점이 코드에 드러나 경쟁 조건이 줄고 수만 개 연결도 적은 메모리로 다루지만, 한 코루틴이 await 없이 오래 계산하거나 블로킹 호출을 하면 루프 전체가 멈춘다."
  ],
  [
   "코루틴·Task·Future의 관계는?",
   "async def 함수를 호출하면 실행되지 않은 코루틴 객체가 나온다. Future는 미래 결과를 담는 저수준 자리표시자이고, Task는 Future의 하위 클래스로 코루틴을 이벤트 루프에 예약해 구동한다(create_task). await coro는 순차 실행, Task로 감싸야 동시 실행된다. Task 참조를 잃으면 GC될 수 있으므로 보관하거나 TaskGroup을 쓴다."
  ],
  [
   "gather와 TaskGroup(3.11)의 차이, 구조적 동시성이란?",
   "gather는 기본적으로 첫 예외를 전파하되 나머지 태스크를 취소하지 않아 고아 태스크가 남을 수 있다. TaskGroup은 async with 블록이 끝날 때 모든 자식의 종료를 보장하고, 하나가 실패하면 나머지를 취소한 뒤 예외를 ExceptionGroup으로 모아 던진다(except*로 처리). 태스크 수명이 블록 범위에 묶이는 것이 구조적 동시성이다."
  ],
  [
   "asyncio에서 블로킹 호출을 하면 안 되는 이유와 대안은?",
   "time.sleep·requests·동기 DB 드라이버·무거운 계산은 이벤트 루프 스레드를 점유해 모든 코루틴을 멈춘다. 대안: ① 비동기 라이브러리 사용 ② asyncio.to_thread(3.9)로 스레드에 위임(I/O·GIL 해제 C 코드) ③ CPU 바운드는 loop.run_in_executor(ProcessPoolExecutor) ④ 디버그 모드로 느린 콜백 탐지."
  ],
  [
   "취소(cancel)는 어떻게 전달되며 올바른 처리 방법은?",
   "task.cancel()은 다음 await 지점에서 코루틴 안에 CancelledError를 던진다. finally나 async with로 자원을 정리하고, CancelledError를 잡았다면 다시 raise해야 한다(삼키면 TaskGroup·timeout이 오동작). asyncio.timeout(3.11)은 내부적으로 취소를 써서 시간 초과를 TimeoutError로 바꾼다."
  ],
  [
   "3.14·3.15에서 asyncio에 추가된 주요 기능은?",
   "3.14: 실행 중 프로세스의 태스크를 python -m asyncio ps PID(평면 표)·pstree PID(호출 트리)로 들여다보는 기능과 capture_call_graph()·print_call_graph() API. 3.15: TaskGroup.cancel()로 목표 달성 시 그룹을 조기 종료(CancelledError 없이 블록 탈출). 그 전 3.13에는 asyncio.Queue.shutdown, 3.12에는 eager_task_factory가 있다."
  ]
 ],
 "notes": "## 1. 개념\n- **이벤트 루프**: 단일 스레드에서 준비된 콜백·태스크를 실행하고, I/O 준비 여부를 selector(epoll·kqueue·IOCP)로 감시하는 스케줄러.\n- **코루틴**(PEP 492, 3.5의 async/await): await 지점에서만 제어를 넘기는 **협력적 멀티태스킹**. 전환 지점이 코드에 보이므로 락이 거의 필요 없다.\n- 적합: 수천~수만 개 동시 연결의 I/O 바운드(웹 서버, 크롤러, 게이트웨이). 부적합: CPU 바운드.\n\n## 2. 동작 원리\n- async def 호출 → 코루틴 객체(아직 실행 안 됨). await는 내부적으로 제너레이터의 yield처럼 루프까지 제어를 돌려준다.\n- **Task**는 코루틴을 루프에 예약해 구동하는 Future 하위 클래스. 순차 await는 동시성이 없고, create_task·gather·TaskGroup으로 감싸야 겹친다.\n- 루프는 Task를 약한 참조로만 들고 있으므로 create_task 결과를 버리면 실행 중 GC될 수 있다 → 참조 보관 또는 TaskGroup.\n\n~~~python\nimport asyncio, time\n\nasync def fetch(i, delay):\n    await asyncio.sleep(delay)          # I/O 대기 흉내: 여기서 루프에 양보\n    return i\n\nasync def main():\n    t = time.perf_counter()\n    for i in range(3):\n        await fetch(i, 0.1)             # 순차: 약 0.3초\n    seq = time.perf_counter() - t\n\n    t = time.perf_counter()\n    res = await asyncio.gather(*(fetch(i, 0.1) for i in range(3)))   # 동시: 약 0.1초\n    conc = time.perf_counter() - t\n    print(res, f\"{seq:.1f}s -> {conc:.1f}s\")    # 예: [0, 1, 2] 0.3s -> 0.1s\n    assert conc < seq / 2\n\n    try:\n        async with asyncio.timeout(0.05):       # 3.11+\n            await fetch(9, 1)\n    except TimeoutError:\n        print(\"timeout\")                        # → timeout\n\nasyncio.run(main())\n~~~\n\n## 3. gather vs TaskGroup — 구조적 동시성\n| 항목 | gather | TaskGroup(3.11+) |\n|---|---|---|\n| 실패 시 형제 태스크 | 취소 안 함(고아 가능) | 모두 취소 |\n| 예외 전달 | 첫 예외(또는 return_exceptions=True) | ExceptionGroup → except* |\n| 수명 보장 | 없음 | async with 종료 시 전원 종료 보장 |\n| 조기 종료 | 직접 cancel | 3.15 TaskGroup.cancel() |\n\n~~~python\nimport asyncio\n\nlog = []\n\nasync def slow(name):\n    try:\n        await asyncio.sleep(1)\n    except asyncio.CancelledError:\n        log.append(f\"{name} cancelled\")   # 정리 작업\n        raise                             # 반드시 다시 던진다\n\nasync def boom():\n    await asyncio.sleep(0.05)\n    raise ValueError(\"bad input\")\n\nasync def main():\n    try:\n        async with asyncio.TaskGroup() as tg:\n            tg.create_task(slow(\"a\"))\n            tg.create_task(slow(\"b\"))\n            tg.create_task(boom())\n    except* ValueError as eg:\n        print(\"잡음:\", [str(e) for e in eg.exceptions])   # → 잡음: ['bad input']\n    print(sorted(log))                                    # → ['a cancelled', 'b cancelled']\n\nasyncio.run(main())\n~~~\n\n## 4. 블로킹 금지·동시성 제한\n- 블로킹 호출은 루프 전체를 멈춘다. I/O형 동기 함수는 asyncio.to_thread(3.9), CPU형은 run_in_executor + ProcessPoolExecutor.\n- 수천 개 요청을 한꺼번에 쏘면 상대 서버·파일 디스크립터가 고갈된다 → asyncio.Semaphore로 동시 실행 상한.\n\n~~~python\nimport asyncio, time\n\nasync def heartbeat(ticks):\n    for _ in range(5):\n        ticks.append(time.perf_counter())\n        await asyncio.sleep(0.02)\n\nasync def run(blocking):\n    ticks = []\n    hb = asyncio.create_task(heartbeat(ticks))\n    await asyncio.sleep(0)\n    if blocking:\n        time.sleep(0.1)                     # 루프 정지: heartbeat도 멈춤\n    else:\n        await asyncio.to_thread(time.sleep, 0.1)   # 다른 스레드에서 대기\n    await hb\n    return max(b - a for a, b in zip(ticks, ticks[1:]))\n\nasync def limited():\n    sem, now, peak = asyncio.Semaphore(3), 0, 0\n    async def job():\n        nonlocal now, peak\n        async with sem:\n            now += 1; peak = max(peak, now)\n            await asyncio.sleep(0.01)\n            now -= 1\n    await asyncio.gather(*(job() for _ in range(20)))\n    return peak\n\nprint(f\"블로킹 최대 간격 {asyncio.run(run(True)):.2f}s\")    # 예: 블로킹 최대 간격 0.10s\nprint(f\"to_thread 최대 간격 {asyncio.run(run(False)):.2f}s\")  # 예: to_thread 최대 간격 0.02s\nprint(\"동시 실행 최대:\", asyncio.run(limited()))            # → 동시 실행 최대: 3\n~~~\n\n## 5. 함정과 설계 판단\n- CancelledError는 3.8부터 BaseException 하위 → except Exception에 안 잡히지만, 잡았다면 다시 raise.\n- 동기·비동기 혼용 시 \"함수 색깔\" 문제: async가 호출 사슬 위로 전염된다. 경계(진입점)를 명확히.\n- asyncio.run은 루프 생성·종료·남은 태스크 정리를 맡는 진입점. 이미 루프가 도는 곳(주피터 등)에서 중첩 호출 불가.\n\n## 6. 버전별 변화·최신 동향\n- 3.5 PEP 492 async/await, 3.7 asyncio.run, 3.9 to_thread, 3.11 TaskGroup·timeout·Runner, 3.12 eager_task_factory, 3.13 asyncio.Queue.shutdown.\n- 3.14: python -m asyncio ps PID / pstree PID로 실행 중인 다른 프로세스의 태스크 표·호출 트리 확인(gh-91048), capture_call_graph()·print_call_graph().\n- 3.15: TaskGroup.cancel()로 목표 달성 시 그룹 조기 종료(gh-127214).\n\n~~~python\n# Python 3.15\nimport asyncio\n\nasync def search(i, found, tg):\n    await asyncio.sleep(0.02 * i)\n    if i == 2:\n        found.append(i)\n        tg.cancel()               # 3.15: 그룹 전체 조기 종료, CancelledError 없이 블록 탈출\n    await asyncio.sleep(1)\n\nasync def main():\n    found = []\n    async with asyncio.TaskGroup() as tg:\n        tasks = [tg.create_task(search(i, found, tg)) for i in range(1, 6)]\n    print(found, all(t.cancelled() for t in tasks))   # → [2] True\n\nasyncio.run(main())\n~~~\n\n> 기술사 포인트: \"협력적 vs 선점형\"을 전환 지점으로 대비하고, 구조적 동시성(TaskGroup)이 고아 태스크·예외 유실을 막는 이유와 블로킹 금지 원칙(to_thread·ProcessPool 위임)을 표와 함께 쓰면 설계 깊이가 드러난다.",
 "sum": "asyncio는 단일 스레드 이벤트 루프가 await 지점에서만 전환하는 협력적 멀티태스킹으로, 대량의 I/O 바운드 동시성에 강하고 블로킹 호출에는 취약하다. Task로 감싸야 동시 실행되며, 3.11 TaskGroup은 실패 시 형제 취소와 ExceptionGroup으로 구조적 동시성을 보장한다. 블로킹 작업은 to_thread·실행기로 위임하고 Semaphore로 동시성을 제한한다.",
 "essay": {
  "q": "파이썬 asyncio에 대하여 가. 이벤트 루프와 협력적 멀티태스킹의 동작 원리 나. gather와 TaskGroup을 비교하여 구조적 동시성의 의미 다. 블로킹 호출·취소·동시성 제한 등 운영 시 설계 고려사항과 최신 버전의 변화를 설명하시오.",
  "intro": "asyncio는 스레드 대신 단일 스레드 이벤트 루프와 코루틴으로 수만 개의 I/O 대기를 겹치는 협력적 동시성 모델이다.",
  "body": [
   "동작 원리: 이벤트 루프와 selector, 코루틴·Task·Future 관계, await 지점 전환",
   "gather vs TaskGroup: 형제 취소, ExceptionGroup·except*, 수명 보장, 구조적 동시성",
   "운영 고려사항: 블로킹 금지와 to_thread·run_in_executor, 취소 전파와 CancelledError 재발생, timeout, Semaphore 동시성 제한",
   "버전 변화: 3.11 TaskGroup·timeout, 3.13 Queue.shutdown, 3.14 asyncio ps/pstree·call graph, 3.15 TaskGroup.cancel"
  ],
  "concl": "asyncio는 I/O 바운드 고동시성에서 자원 효율이 최고이나 블로킹 하나가 전체를 멈추므로, 구조적 동시성과 블로킹 격리를 코딩 규칙으로 강제해야 한다.",
  "kw": [
   "이벤트 루프",
   "협력적",
   "코루틴",
   "Task",
   "TaskGroup",
   "ExceptionGroup",
   "to_thread",
   "CancelledError",
   "Semaphore"
  ]
 },
 "rel": [
  "rt-threading",
  "lc-generator",
  "rt-concurrency-choice"
 ]
},
{
 "id": "rt-interpreters",
 "s": "rt",
 "area": "동시성",
 "title": "다중 인터프리터",
 "kw": [
  "서브인터프리터",
  "PEP 684",
  "PEP 734",
  "concurrent.interpreters",
  "InterpreterPoolExecutor",
  "인터프리터별 GIL",
  "Queue",
  "격리"
 ],
 "cues": [
  [
   "서브인터프리터란 무엇이며 어떤 역사를 거쳤는가?",
   "한 프로세스 안에서 서로 격리된 여러 파이썬 인터프리터(각자 sys.modules·builtins·__main__)를 돌리는 기능이다. 20년 넘게 C API(Py_NewInterpreter)로만 쓸 수 있었고(mod_wsgi 등), 3.12의 PEP 684로 인터프리터마다 별도 GIL을 갖게 되었으며, 3.14의 PEP 734로 표준 라이브러리 concurrent.interpreters 모듈이 생겼다."
  ],
  [
   "PEP 684 인터프리터별 GIL이 가능해진 핵심 작업은?",
   "전역 상태를 인터프리터 단위로 옮기는 격리 작업이다. 정적 전역 객체를 불멸화하거나 인터프리터 상태로 이동하고, 표준 라이브러리 확장 모듈을 다단계 초기화(PEP 489)·모듈별 상태로 바꿨다. 그 결과 인터프리터마다 GIL을 따로 두어 3.12부터 한 프로세스에서 진짜 병렬 실행이 가능해졌다."
  ],
  [
   "concurrent.interpreters의 데이터 공유 모델은?",
   "기본은 공유 없음(CSP·액터 스타일)이다. ① create_queue()로 만든 Queue로 객체를 주고받고 ② prepare_main()으로 값을 주입하며 ③ call()로 함수와 인자를 보낸다. int·str·bytes·tuple·None·memoryview 등 \"공유 가능\" 객체는 효율적으로 넘어가고, 나머지는 pickle로 대체된다. 진짜 메모리 공유는 memoryview 정도로 제한된다."
  ],
  [
   "스레드·프로세스·free-threading과 비교한 서브인터프리터의 위치는?",
   "\"스레드의 효율에 프로세스의 격리\"를 노린다. 프로세스보다 생성·통신이 가볍고 같은 주소 공간을 쓰며, 스레드와 달리 상태를 공유하지 않아 경쟁 조건이 적다. free-threading은 공유를 허용하고 동기화 책임을 개발자에게 두는 반면, 서브인터프리터는 opt-in 공유로 격리를 기본값으로 둔다."
  ],
  [
   "InterpreterPoolExecutor의 특징과 제약은?",
   "3.14에 추가된 concurrent.futures 실행기로, 각 워커 스레드가 독립 인터프리터를 가져 CPU 바운드 작업을 병렬 실행한다. 인터페이스는 ThreadPoolExecutor와 같지만 함수·인자·결과는 공유 가능하거나 pickle 가능해야 하고, 워커 인터프리터의 전역 상태는 호출 사이에 격리된다."
  ],
  [
   "다중 인터프리터의 현재 한계(3.14 기준)는?",
   "① 인터프리터 시작이 아직 최적화되지 않음 ② 인터프리터당 메모리 사용이 필요 이상 ③ 객체를 진짜로 공유할 수단이 memoryview 외에 거의 없음 ④ PyPI의 많은 C 확장이 아직 호환되지 않음(표준 라이브러리 확장은 모두 호환) ⑤ 다중 인터프리터 프로그래밍 방식이 익숙하지 않음."
  ]
 ],
 "notes": "## 1. 개념과 역사\n- **서브인터프리터**: 한 프로세스 안에서 서로 격리된 인터프리터(각자 sys.modules·builtins·__main__·임포트 상태). 객체는 인터프리터 간에 공유되지 않는다.\n- 역사: 20년 넘게 C API(Py_NewInterpreter)로만 존재(mod_wsgi 등이 사용) → 3.12 **PEP 684 인터프리터별 GIL** → 3.14 **PEP 734 concurrent.interpreters**(표준 라이브러리 공개 API) + concurrent.futures.InterpreterPoolExecutor.\n- 그 사이 PEP 554(파이썬 API 제안)는 PEP 734로 대체되었다.\n\n## 2. 동작 원리 — 격리가 병렬성을 만든다\n- 3.12 이전에는 모든 인터프리터가 하나의 GIL을 공유해 병렬성이 없었다.\n- PEP 684는 전역 런타임 상태를 인터프리터 상태로 옮기고, 정적 객체를 불멸화하며, 확장 모듈을 다단계 초기화(PEP 489)와 모듈별 상태로 바꿔 **인터프리터마다 GIL**을 갖게 했다.\n- 같은 OS 프로세스·주소 공간이지만 파이썬 객체 그래프가 겹치지 않으므로 GIL 없이도 서로 간섭하지 않는다.\n\n~~~python\n# Python 3.14\nfrom concurrent import interpreters\nimport math\n\ninterp = interpreters.create()\nx = \"main\"\ninterp.exec(\"x = 'sub'\\nimport sys\\nloaded = 'json' in sys.modules\")\nprint(x)                                  # → main  (전역이 격리됨)\nprint(interp.call(math.factorial, 10))    # → 3628800 (함수 호출 결과 반환)\n\ntry:\n    interp.exec(\"1 / 0\")\nexcept interpreters.ExecutionFailed as e:\n    print(\"ExecutionFailed:\", e.excinfo.type.__name__)   # → ExecutionFailed: ZeroDivisionError\n\nfor obj in (1, \"s\", b\"b\", (1, 2), None, [1], {\"k\": 1}):\n    print(type(obj).__name__, interpreters.is_shareable(obj), end=\"; \")\nprint()\n# → int True; str True; bytes True; tuple True; NoneType True; list False; dict False;\ninterp.close()\n~~~\n\n## 3. 데이터 교환 모델\n| 수단 | 동작 | 비고 |\n|---|---|---|\n| prepare_main(**kw) | 대상 인터프리터 __main__에 값 주입 | 공유 가능 객체 또는 pickle |\n| Interpreter.call(fn, *args) | 함수 실행 후 결과 반환 | 상태 없는 함수는 직접, 그 외 pickle 대체 |\n| call_in_thread(fn, ...) | 새 스레드에서 call | 병렬 실행용 |\n| create_queue() | 인터프리터 간 FIFO | 공유 가능 객체는 효율적으로, 나머지는 pickle |\n| memoryview | 버퍼 공유 | 현재 사실상 유일한 진짜 메모리 공유 |\n\n- \"공유 가능\"(shareable): int·float·str·bytes·None·bool·공유 가능 원소의 tuple·memoryview·Queue 등. list·dict 같은 가변 객체는 공유되지 않는다.\n- 설계 철학: CSP·액터 모델 — \"메모리를 공유해 통신하지 말고, 통신으로 메모리를 공유하라.\"\n\n~~~python\n# Python 3.14\nfrom concurrent import interpreters\nfrom concurrent.futures import InterpreterPoolExecutor, ThreadPoolExecutor\nimport time\n\nq = interpreters.create_queue()\nworkers = [interpreters.create() for _ in range(2)]\nfor i, w in enumerate(workers):\n    w.prepare_main(q=q, wid=i)\n    w.exec(\"q.put((wid, sum(range(10))))\")\nprint(sorted(q.get() for _ in workers))   # → [(0, 45), (1, 45)]\nfor w in workers:\n    w.close()\n\ndef cpu(n):\n    s = 0\n    for i in range(n):\n        s += i * i\n    return s\n\nfor Ex in (ThreadPoolExecutor, InterpreterPoolExecutor):\n    t = time.perf_counter()\n    with Ex(max_workers=4) as ex:\n        out = list(ex.map(cpu, [1_500_000] * 4))\n    print(Ex.__name__, f\"{time.perf_counter() - t:.2f}s\")\n# 예: ThreadPoolExecutor 0.19s / InterpreterPoolExecutor 0.10s (GIL 빌드, 이 컨테이너 4코어 실측)\n~~~\n\n## 4. 스레드·프로세스·free-threading과 비교\n| 항목 | 스레드(GIL) | 프로세스 | 서브인터프리터 | free-threading |\n|---|---|---|---|---|\n| CPU 병렬성 | 없음 | 있음 | 있음 | 있음 |\n| 상태 공유 | 전부 공유 | 없음 | opt-in(Queue·memoryview) | 전부 공유 |\n| 통신 비용 | 최저 | pickle + IPC | 공유 가능 객체는 낮음, 아니면 pickle | 최저 |\n| 격리·장애 전파 | 약함 | 강함(프로세스 경계) | 중간(같은 프로세스, 세그폴트는 전체 종료) | 약함 |\n| 동기화 부담 | 중간 | 낮음 | 낮음 | 높음 |\n| C 확장 요구 | 없음 | 없음 | 다단계 초기화·모듈별 상태 | Py_mod_gil·스레드 안전 |\n\n## 5. 제약과 설계 판단\n- What's New 3.14가 밝힌 한계: 시작 비용 미최적화, 인터프리터당 메모리 과다, memoryview 외 공유 수단 부족, PyPI C 확장 다수 미호환(표준 라이브러리 확장은 모두 호환), 익숙하지 않은 프로그래밍 모델.\n- Cython·pybind11·nanobind·PyO3 지원 작업이 진행 중이며, 격리 작업은 free-threading 지원 작업과 상당 부분 겹친다.\n- 적합: 격리된 작업 단위가 많은 CPU 바운드 처리, 플러그인 샌드박스(보안 경계는 아님), 프로세스 수를 줄이고 싶은 서버. 부적합: 큰 가변 객체를 자주 공유해야 하는 작업.\n\n## 6. 버전별 변화·최신 동향\n- 3.12: PEP 684 인터프리터별 GIL(C API 전용, 파이썬에서는 비공개 모듈로만 접근).\n- 3.14: PEP 734 concurrent.interpreters, InterpreterPoolExecutor(gh-124548).\n- 3.15: PEP 788로 인터프리터 종료 중 스레드 상태 부착 시 교착을 막는 인터프리터 가드·뷰 C API 추가, PyGILState 계열은 소프트 폐기.\n\n> 기술사 포인트: 서브인터프리터를 \"프로세스의 격리 + 스레드의 효율\"로 정의하고, PEP 684(병렬성 기반)와 PEP 734(파이썬 API)를 구분한 뒤, 4모델 비교표와 C 확장 호환성 한계를 근거로 적용 범위를 판단하라.",
 "sum": "다중 인터프리터는 한 프로세스 안에 서로 격리된 인터프리터를 두어, 3.12 PEP 684의 인터프리터별 GIL로 진짜 병렬 실행을 얻는다. 3.14 PEP 734의 concurrent.interpreters와 InterpreterPoolExecutor로 파이썬에서 직접 쓸 수 있으며, 데이터는 Queue·call·prepare_main으로 주고받는 opt-in 공유 모델이다. 시작 비용·메모리·C 확장 호환성이 아직 한계다.",
 "essay": {
  "q": "CPython의 다중 인터프리터(서브인터프리터)에 대하여 가. 개념과 발전 과정(PEP 684, PEP 734) 나. 격리 모델과 인터프리터 간 데이터 교환 방식 다. 스레드·프로세스·free-threading과의 비교 및 적용 시 제약사항을 설명하시오.",
  "intro": "서브인터프리터는 \"옵트인 공유를 가진 스레드\"로서 프로세스의 격리와 스레드의 효율 사이에 위치한 세 번째 병렬화 모델이다.",
  "body": [
   "개념과 발전: C API 시절, 3.12 PEP 684 인터프리터별 GIL(전역 상태 격리·다단계 초기화), 3.14 PEP 734 concurrent.interpreters",
   "격리와 데이터 교환: 공유 없음 기본, 공유 가능 객체, Queue·prepare_main·call·call_in_thread, memoryview, pickle 대체",
   "4모델 비교: CPU 병렬성, 공유 방식, 통신 비용, 장애 격리, 동기화 부담, C 확장 요구사항",
   "제약과 적용: 시작 비용·메모리, C 확장 호환성, InterpreterPoolExecutor 활용 범위"
  ],
  "concl": "서브인터프리터는 격리를 기본값으로 하는 안전한 병렬 모델이나 생태계 호환성이 성숙 중이므로, 표준 라이브러리 위주 CPU 작업부터 InterpreterPoolExecutor로 시범 적용하는 것이 현실적이다.",
  "kw": [
   "서브인터프리터",
   "인터프리터별 GIL",
   "PEP 684",
   "PEP 734",
   "concurrent.interpreters",
   "InterpreterPoolExecutor",
   "Queue",
   "공유 가능",
   "격리"
  ]
 },
 "rel": [
  "rt-gil",
  "rt-multiprocessing",
  "rt-concurrency-choice"
 ]
},
{
 "id": "rt-concurrency-choice",
 "s": "rt",
 "area": "동시성",
 "title": "동시성 모델 선택 전략",
 "kw": [
  "동시성 vs 병렬성",
  "I/O 바운드",
  "CPU 바운드",
  "암달의 법칙",
  "의사결정 트리",
  "혼합 아키텍처",
  "Celery",
  "Ray"
 ],
 "cues": [
  [
   "동시성(concurrency)과 병렬성(parallelism)의 차이는?",
   "동시성은 여러 작업이 겹쳐 진행되도록 구조화하는 것(한 코어에서 번갈아 실행해도 됨)이고, 병렬성은 여러 작업이 같은 순간 여러 코어에서 실제로 실행되는 것이다. asyncio와 GIL 빌드 스레드는 동시성, 멀티프로세싱·서브인터프리터·free-threading은 병렬성을 준다."
  ],
  [
   "작업이 I/O 바운드인지 CPU 바운드인지 어떻게 판별하는가?",
   "같은 구간의 CPU 시간(time.process_time)과 벽시계 시간(time.perf_counter)을 비교한다. 비율이 1에 가까우면 CPU 바운드, 0에 가까우면 대기가 대부분인 I/O 바운드다. 프로파일러(cProfile, 3.15 profiling.sampling)로 시간이 계산 함수와 소켓·파일 대기 중 어디에 쓰이는지도 확인한다."
  ],
  [
   "암달의 법칙이 동시성 설계에 주는 시사점은?",
   "전체 중 병렬화 가능한 비율 p, 프로세서 수 N일 때 속도 향상 S = 1 / ((1 - p) + p / N). p = 0.9이면 N이 무한대여도 최대 10배다. 직렬 구간(락, 직렬화, 결과 병합, GIL 구간)을 줄이는 것이 코어를 늘리는 것보다 중요하며, 프로세스 병렬화의 pickle 비용도 직렬 구간에 더해진다."
  ],
  [
   "I/O 바운드 작업에서 threading과 asyncio 중 무엇을 고르는가?",
   "동시 연결이 수천 이상이고 비동기 라이브러리가 갖춰졌으면 asyncio(메모리·전환 비용 최소, 구조적 동시성). 기존 동기 라이브러리를 그대로 써야 하거나 동시성이 수십~수백 수준이면 ThreadPoolExecutor가 단순하다. 혼용 시 asyncio.to_thread로 동기 코드를 격리한다."
  ],
  [
   "CPU 바운드 작업의 선택지와 기준은?",
   "① NumPy 등 GIL을 푸는 네이티브 연산으로 벡터화(먼저 검토) ② ProcessPoolExecutor: 가장 성숙, pickle·메모리 비용 ③ InterpreterPoolExecutor(3.14): 가볍지만 C 확장 호환성 확인 필요 ④ free-threaded 빌드(3.14 공식 지원): 공유 메모리 병렬, 의존성의 Py_mod_gil 지원과 단일 스레드 5~10% 저하 감수 ⑤ 여러 머신이면 Celery(작업 큐)·Ray(분산 액터·태스크)."
  ],
  [
   "asyncio와 ProcessPoolExecutor를 섞는 혼합 아키텍처는 어떻게 구성하는가?",
   "이벤트 루프가 네트워크 I/O를 담당하고, CPU 바운드 요청은 loop.run_in_executor(process_pool, fn, args)로 프로세스 풀에 위임한 뒤 결과를 await한다. 루프는 계산 중에도 다른 요청을 계속 처리하며, 풀 크기는 코어 수, 인자·결과는 작게(pickle 비용) 유지한다."
  ]
 ],
 "notes": "## 1. 개념 — 동시성 vs 병렬성\n- **동시성**: 여러 작업을 겹쳐 진행하도록 구조화(대기 시간 숨기기). 한 코어에서도 가능.\n- **병렬성**: 여러 작업을 같은 순간 여러 코어에서 실행(계산 시간 나누기).\n- 파이썬 선택지: threading·asyncio(동시성), multiprocessing·서브인터프리터·free-threading·네이티브 확장(병렬성), Celery·Ray(분산).\n\n## 2. 먼저 측정한다 — 바운드 판별\n- CPU 시간/벽시계 시간 비율 ≈ 1 → CPU 바운드, ≈ 0 → I/O 바운드(대기).\n- 다음 단계로 프로파일러(cProfile, 3.15의 profiling.sampling 샘플링 프로파일러)로 핫스팟 확인.\n\n~~~python\nimport time\n\ndef classify(fn):\n    w, c = time.perf_counter(), time.process_time()\n    fn()\n    w, c = time.perf_counter() - w, time.process_time() - c\n    ratio = c / w\n    return (\"CPU 바운드\" if ratio > 0.7 else \"I/O 바운드\" if ratio < 0.3 else \"혼합\"), round(ratio, 1)\n\ndef cpu():\n    sum(i * i for i in range(2_000_000))\n\ndef io():\n    time.sleep(0.2)        # 네트워크·디스크 대기 흉내\n\ndef mixed():\n    time.sleep(0.1)        # 대기 절반\n    cpu()                  # 계산 절반\n\nfor f in (cpu, io, mixed):\n    print(f.__name__, classify(f))\n# 예: cpu ('CPU 바운드', 1.0) / io ('I/O 바운드', 0.0) / mixed ('혼합', 0.4)\n~~~\n\n## 3. 암달의 법칙 — 직렬 구간이 상한을 정한다\n- S(N) = 1 / ((1 - p) + p / N). p는 병렬화 가능한 비율, N은 작업자 수.\n- 프로세스 병렬화의 pickle·IPC, 결과 병합, 락 보호 구간, GIL 구간은 모두 (1 - p)에 들어간다.\n- 구스타프슨의 법칙: 문제 크기를 키우면 병렬 부분이 커져 확장성이 좋아진다(데이터 병렬 배치 처리).\n\n~~~python\ndef amdahl(p, n):\n    return 1 / ((1 - p) + p / n)\n\nfor p in (0.5, 0.9, 0.99):\n    row = [f\"{amdahl(p, n):5.2f}\" for n in (2, 4, 16, 1_000_000)]\n    print(f\"p={p}:\", \" \".join(row))\n# → p=0.5:  1.33  1.60  1.88  2.00\n# → p=0.9:  1.82  3.08  6.40 10.00\n# → p=0.99:  1.98  3.88 13.91 99.99\nassert round(amdahl(0.9, 10**9)) == 10\n~~~\n\n## 4. 모델 비교표\n| 모델 | 적합 | 병렬성 | 공유 | 비용·위험 | 성숙도 |\n|---|---|---|---|---|---|\n| threading | I/O 바운드, 동기 라이브러리 | GIL 빌드 없음 | 전부 | 경쟁 조건 | 높음 |\n| asyncio | 대규모 I/O 동시성 | 없음(단일 스레드) | 루프 내 | 블로킹 하나가 전체 정지, 함수 색깔 | 높음 |\n| multiprocessing | CPU 바운드 | 있음 | 명시적(IPC·공유 메모리) | 생성·pickle·메모리 | 높음 |\n| 서브인터프리터(3.14) | 격리된 CPU 작업 | 있음 | opt-in | C 확장 호환성 | 낮음(신규) |\n| free-threading(3.14t) | 공유 메모리 CPU 병렬 | 있음 | 전부 | 단일 스레드 5~10% 저하, 의존성 지원 | 중간 |\n| 네이티브(NumPy·Cython·Rust) | 수치·핫루프 | GIL 해제 구간 | 버퍼 | 빌드·이식성 | 높음 |\n| Celery·Ray | 여러 머신, 장시간 작업 | 클러스터 | 브로커·객체 저장소 | 운영 복잡도 | 높음 |\n\n## 5. 의사결정 트리\n~~~text\n작업 측정(CPU/벽시계 비율, 프로파일)\n├─ I/O 바운드\n│   ├─ 동시 연결 수천+ & 비동기 라이브러리 있음 → asyncio (+ Semaphore로 상한)\n│   └─ 동기 라이브러리, 수십~수백 → ThreadPoolExecutor\n├─ CPU 바운드\n│   ├─ 벡터화 가능? → NumPy 등 네이티브 (가장 먼저)\n│   ├─ 한 머신, 작업 독립·데이터 작음 → ProcessPoolExecutor (대안: InterpreterPoolExecutor)\n│   ├─ 큰 공유 데이터·잦은 공유 → free-threaded 빌드 또는 shared_memory\n│   └─ 여러 머신·장시간·재시도 필요 → Celery(작업 큐) / Ray(분산)\n└─ 혼합 → asyncio 앞단 + run_in_executor(ProcessPool) 뒷단\n~~~\n\n## 6. 혼합 아키텍처 — asyncio + ProcessPool\n~~~python\nimport asyncio, time\nfrom concurrent.futures import ProcessPoolExecutor\nimport multiprocessing as mp\n\ndef crunch(n):                          # CPU 바운드: 프로세스에서 실행\n    return sum(i * i for i in range(n))\n\nasync def io_task(i):                   # I/O 바운드: 루프에서 실행\n    await asyncio.sleep(0.2)\n    return f\"io{i}\"\n\nasync def main(pool):\n    loop = asyncio.get_running_loop()\n    t = time.perf_counter()\n    cpu_jobs = [loop.run_in_executor(pool, crunch, 3_000_000) for _ in range(2)]\n    io_jobs = [io_task(i) for i in range(3)]\n    res = await asyncio.gather(*cpu_jobs, *io_jobs)\n    print(res[2:], f\"{time.perf_counter() - t:.1f}s\")   # 예: ['io0', 'io1', 'io2'] 0.2s\n    # 총 시간 ≈ max(I/O 0.2s, 계산 시간) — 합이 아니라 겹친다\n    assert all(r > 0 for r in res[:2])\n\nif __name__ == \"__main__\":\n    with ProcessPoolExecutor(2, mp_context=mp.get_context(\"spawn\")) as pool:\n        asyncio.run(main(pool))\n~~~\n- 계산이 도는 동안 루프는 I/O 태스크를 계속 진행한다. 풀은 앱 수명 동안 재사용(생성 비용 상각), 인자·결과는 작게.\n\n## 7. 버전별 변화·최신 동향\n- 3.14: free-threading 공식 지원(PEP 779), concurrent.interpreters·InterpreterPoolExecutor(PEP 734), POSIX 기본 forkserver → 선택지가 넓어진 대신 \"측정 기반 선택\"의 중요성이 커졌다.\n- 3.15: abi3t로 free-threaded 휠 배포가 쉬워지고, profiling.sampling(PEP 799)으로 운영 중 프로세스를 낮은 오버헤드로 측정할 수 있다.\n\n> 기술사 포인트: \"측정 → 바운드 판별 → 암달 상한 계산 → 비교표 → 의사결정 트리 → 혼합 아키텍처\" 순서로 쓰고, 정답은 하나가 아니라 직렬 구간과 운영 복잡도를 함께 최소화하는 조합이라는 견해로 마무리하라.",
 "sum": "동시성은 대기를 겹치고 병렬성은 계산을 나누므로, 먼저 CPU/벽시계 시간 비율과 프로파일로 I/O·CPU 바운드를 판별해야 한다. 암달의 법칙상 직렬 구간이 상한을 정하므로 I/O는 asyncio·스레드, CPU는 네이티브 벡터화·프로세스·서브인터프리터·free-threading, 분산은 Celery·Ray를 고른다. 실무에서는 asyncio 앞단과 ProcessPool 뒷단의 혼합 구조가 흔하다.",
 "essay": {
  "q": "파이썬 애플리케이션의 동시성 모델 선택에 대하여 가. 동시성과 병렬성의 차이 및 작업 특성(I/O·CPU 바운드) 판별 방법 나. threading·asyncio·multiprocessing·서브인터프리터·free-threading·분산 프레임워크 비교 다. 암달의 법칙을 고려한 의사결정 절차와 혼합 아키텍처를 제시하시오.",
  "intro": "3.14 이후 파이썬의 동시성 선택지는 다섯 가지 이상으로 늘었으며, 올바른 선택은 직관이 아니라 측정에서 출발해야 한다.",
  "body": [
   "동시성 vs 병렬성과 판별: process_time/perf_counter 비율, 프로파일러(cProfile·profiling.sampling)",
   "모델 비교: 적합 작업, 병렬성, 공유 방식, 비용·위험, 성숙도(표)",
   "암달의 법칙: S = 1/((1-p)+p/N), 직렬 구간(pickle·락·병합) 최소화, 구스타프슨",
   "의사결정 트리와 혼합 아키텍처: asyncio + run_in_executor(ProcessPool), Celery·Ray로 확장"
  ],
  "concl": "단일 정답은 없으며 측정으로 바운드를 확인하고 직렬 구간과 운영 복잡도를 함께 최소화하는 가장 단순한 모델을 고르는 것이 원칙이다.",
  "kw": [
   "동시성",
   "병렬성",
   "I/O 바운드",
   "CPU 바운드",
   "암달의 법칙",
   "asyncio",
   "ProcessPoolExecutor",
   "free-threading",
   "의사결정"
  ]
 },
 "rel": [
  "rt-asyncio",
  "rt-multiprocessing",
  "rt-profiling"
 ]
}
);
