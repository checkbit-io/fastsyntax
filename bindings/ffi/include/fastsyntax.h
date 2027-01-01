/* FastSyntax Frozen C-ABI Header (ABI v1)
 * Apache-2.0 License - Checkbit Research
 *
 * Thread-safety: A FastSyntaxHandle is immutable and lock-free after creation.
 * Share one handle across all proxy worker threads; free on shutdown.
 */
#ifndef FASTSYNTAX_H
#define FASTSYNTAX_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define FASTSYNTAX_ABI_VERSION 1u

#define FASTSYNTAX_ACTION_ALLOW     0u
#define FASTSYNTAX_ACTION_WATCH     1u
#define FASTSYNTAX_ACTION_BLOCK_403 2u

#define FASTSYNTAX_OK                0
#define FASTSYNTAX_ERR_NULL_PTR     -1
#define FASTSYNTAX_ERR_PANIC        -2
#define FASTSYNTAX_ERR_BUF_TOO_SMALL -3

typedef struct FastSyntaxHandle FastSyntaxHandle;

typedef struct FastSyntaxRequestC {
    const uint8_t *method_ptr;
    size_t         method_len;
    const uint8_t *path_ptr;
    size_t         path_len;
    const uint8_t *headers_ptr;
    size_t         headers_len;
    const uint8_t *body_ptr;
    size_t         body_len;
    uint8_t        watch_only; /* non-zero = never emit BLOCK_403 */
} FastSyntaxRequestC;

typedef struct FastSyntaxVerdictC {
    uint8_t     action;
    uint8_t     pregate_triggered;
    uint8_t     deterministic;
    uint8_t     _reserved;
    float       calibrated_score;
    float       raw_attack_prob;
    float       max_benign_genre_prob;
    const char *top_family; /* static NUL-terminated string; do not free */
} FastSyntaxVerdictC;

uint32_t fastsyntax_abi_version(void);

FastSyntaxHandle *fastsyntax_guard_new_bundled(void);
FastSyntaxHandle *fastsyntax_guard_new_from_bytes(const uint8_t *bytes_ptr, size_t bytes_len);
void              fastsyntax_guard_free(FastSyntaxHandle *handle);

int32_t fastsyntax_evaluate(
    const FastSyntaxHandle   *handle,
    const FastSyntaxRequestC *req,
    FastSyntaxVerdictC       *out
);

int32_t fastsyntax_evaluate_explain_json(
    const FastSyntaxHandle   *handle,
    const FastSyntaxRequestC *req,
    FastSyntaxVerdictC       *out,
    uint8_t                  *json_buf,
    size_t                    json_cap,
    size_t                   *json_len
);

#ifdef __cplusplus
}
#endif

#endif /* FASTSYNTAX_H */
