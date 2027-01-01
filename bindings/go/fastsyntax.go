// Package fastsyntax provides Go bindings over FastSyntax's frozen C-ABI (libfastsyntax_ffi).
// Suitable for embedding in Go reverse proxies (Traefik, Caddy, custom net/http middleware,
// or Coraza custom operators) with a single lock-free shared Guard across goroutines.
package fastsyntax

/*
#cgo CFLAGS: -I${SRCDIR}/../ffi/include
#cgo LDFLAGS: -L${SRCDIR}/../../target/release -lfastsyntax_ffi -lm -ldl
#include <stdlib.h>
#include "fastsyntax.h"
*/
import "C"
import (
	"errors"
	"net/http"
	"strings"
	"unsafe"
)

// Action mirrors FastSyntax's graduated verdict.
type Action uint8

const (
	ActionAllow    Action = 0
	ActionWatch    Action = 1
	ActionBlock403 Action = 2
)

func (a Action) String() string {
	switch a {
	case ActionAllow:
		return "ALLOW"
	case ActionWatch:
		return "WATCH"
	case ActionBlock403:
		return "BLOCK_403"
	default:
		return "UNKNOWN"
	}
}

// Verdict is the stateless evaluation output for a single HTTP request.
type Verdict struct {
	Action             Action
	PregateTriggered   bool
	Deterministic      bool
	CalibratedScore    float32
	RawAttackProb      float32
	MaxBenignGenreProb float32
	TopFamily          string
}

// Guard holds an immutable, thread-safe handle to FastSyntax's Rust engine.
// Share a single Guard across all HTTP handler goroutines; call Close on shutdown.
type Guard struct {
	handle *C.FastSyntaxHandle
}

// NewBundled loads the bundled v13.3 SafeTensors model.
func NewBundled() (*Guard, error) {
	if C.fastsyntax_abi_version() != 1 {
		return nil, errors.New("fastsyntax: unsupported C-ABI version")
	}
	h := C.fastsyntax_guard_new_bundled()
	if h == nil {
		return nil, errors.New("fastsyntax: failed to initialize bundled guard")
	}
	return &Guard{handle: h}, nil
}

// NewFromBytes loads a custom SafeTensors model bundle from bytes.
func NewFromBytes(model []byte) (*Guard, error) {
	if len(model) == 0 {
		return nil, errors.New("fastsyntax: empty model bytes")
	}
	h := C.fastsyntax_guard_new_from_bytes((*C.uint8_t)(unsafe.Pointer(&model[0])), C.size_t(len(model)))
	if h == nil {
		return nil, errors.New("fastsyntax: invalid SafeTensors bundle")
	}
	return &Guard{handle: h}, nil
}

// Close frees the underlying Rust handle. Safe to call multiple times.
func (g *Guard) Close() {
	if g != nil && g.handle != nil {
		C.fastsyntax_guard_free(g.handle)
		g.handle = nil
	}
}

func bytesPtr(b []byte) (*C.uint8_t, C.size_t) {
	if len(b) == 0 {
		return nil, 0
	}
	return (*C.uint8_t)(unsafe.Pointer(&b[0])), C.size_t(len(b))
}

// Evaluate inspects a single HTTP request (method, path+query, flat CRLF headers, body).
func (g *Guard) Evaluate(method, pathAndQuery, headers string, body []byte, watchOnly bool) (Verdict, error) {
	if g == nil || g.handle == nil {
		return Verdict{}, errors.New("fastsyntax: guard is closed")
	}
	mb := []byte(method)
	pb := []byte(pathAndQuery)
	hb := []byte(headers)

	mp, ml := bytesPtr(mb)
	pp, pl := bytesPtr(pb)
	hp, hl := bytesPtr(hb)
	bp, bl := bytesPtr(body)

	var wo C.uint8_t
	if watchOnly {
		wo = 1
	}
	req := C.FastSyntaxRequestC{
		method_ptr:  mp,
		method_len:  ml,
		path_ptr:    pp,
		path_len:    pl,
		headers_ptr: hp,
		headers_len: hl,
		body_ptr:    bp,
		body_len:    bl,
		watch_only:  wo,
	}
	var out C.FastSyntaxVerdictC
	rc := C.fastsyntax_evaluate(g.handle, &req, &out)
	if rc != C.FASTSYNTAX_OK {
		return Verdict{}, errors.New("fastsyntax: evaluation error")
	}
	return Verdict{
		Action:             Action(out.action),
		PregateTriggered:   out.pregate_triggered != 0,
		Deterministic:      out.deterministic != 0,
		CalibratedScore:    float32(out.calibrated_score),
		RawAttackProb:      float32(out.raw_attack_prob),
		MaxBenignGenreProb: float32(out.max_benign_genre_prob),
		TopFamily:          C.GoString(out.top_family),
	}, nil
}

// FlattenHeaders converts net/http.Header into FastSyntax's CRLF header block.
func FlattenHeaders(h http.Header) string {
	var sb strings.Builder
	for k, vals := range h {
		for _, v := range vals {
			sb.WriteString(k)
			sb.WriteString(": ")
			sb.WriteString(v)
			sb.WriteString("\r\n")
		}
	}
	return sb.String()
}
