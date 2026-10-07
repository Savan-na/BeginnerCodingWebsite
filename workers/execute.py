import json
import sys
import traceback
from itertools import islice


def _execute(request):
    limits = request["limits"]
    output_bytes = 0
    output_limited = False

    class OutputLimitReached(Exception):
        pass

    class BoundedOutput:
        encoding = "utf-8"

        def __init__(self):
            self.parts = []
            self.code_points = 0

        def write(self, text):
            nonlocal output_bytes, output_limited
            encoded = text.encode("utf-8", errors="replace")
            available = max(0, limits["outputBytes"] - output_bytes)
            kept = encoded[:available]
            decoded = kept.decode("utf-8", errors="ignore")
            self.parts.append(decoded)
            self.code_points += len(decoded)
            output_bytes += len(kept)
            if len(encoded) > available:
                output_limited = True
                raise OutputLimitReached("Combined stdout/stderr exceeded the output limit")
            return len(text)

        def flush(self):
            pass

        def isatty(self):
            return False

    def display(value, depth=0):
        kind = type(value)
        if kind is type(None):
            return "None"
        if kind in (bool, float):
            return str(value)
        if kind is int:
            return str(value) if value.bit_length() < 256 else "<large integer>"
        if kind is str:
            return repr(value[:120]) + ("..." if len(value) > 120 else "")
        if depth >= limits["valueDepth"]:
            return "<depth limit>"
        if kind in (list, tuple):
            return "[" + ", ".join(display(v, depth + 1) for v in value[:8]) + (", ..." if len(value) > 8 else "") + "]"
        if kind is dict:
            entries = list(islice(value.items(), 8))
            return "{" + ", ".join(display(k, depth + 1) + ": " + display(v, depth + 1) for k, v in entries) + (", ..." if len(value) > 8 else "") + "}"
        return "<" + kind.__name__[:60] + ">"

    events = []
    trace_truncated = False

    def trace(frame, event, arg):
        nonlocal trace_truncated
        if frame.f_code.co_filename != "<student>":
            return trace
        if event in ("line", "call", "return", "exception"):
            if len(events) >= limits["traceEvents"]:
                trace_truncated = True
                return trace
            visible = [(k, v) for k, v in frame.f_locals.items() if not k.startswith("__")][:32]
            events.append({"event": event, "line": frame.f_lineno,
                           "locals": {k: {"kind": type(v).__name__, "display": display(v)} for k, v in visible},
                           "stdoutCodePointEnd": stdout.code_points})
        return trace

    stdout, stderr = BoundedOutput(), BoundedOutput()
    original_out, original_err = sys.stdout, sys.stderr
    error = None
    status = "finished"
    try:
        sys.stdout, sys.stderr = stdout, stderr
        code = compile(request["source"], "<student>", "exec")
        if request["mode"] == "trace":
            sys.settrace(trace)
        exec(code, {"__name__": "__main__"})
    except BaseException as exc:
        sys.settrace(None)
        status = "output_limit" if output_limited else "failed"
        student_frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "<student>"]
        # An exception's arbitrary lineno may refer to another file. Compiler
        # SyntaxError locations belong to this source only with <student> origin.
        source_line = (getattr(exc, "lineno", None)
                       if isinstance(exc, SyntaxError) and getattr(exc, "filename", None) == "<student>"
                       else None) or (student_frames[-1].lineno if student_frames else None)
        error = {"type": type(exc).__name__, "message": str(exc)[:2048],
                 "traceback": "".join(traceback.format_exception(exc))[-8192:],
                 "line": source_line}
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr = original_out, original_err
    if output_limited:
        status = "output_limit"
    result = {"status": status, "stdout": "".join(stdout.parts), "stderr": "".join(stderr.parts),
              "error": error, "trace": events, "traceTruncated": trace_truncated}
    if request["mode"] == "trace":
        result["stdoutCaptureVersion"] = 1
    return json.dumps(result)


_execute(json.loads(_request_json))
