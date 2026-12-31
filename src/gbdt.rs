//! Compact 8-byte/node GBDT meta-arbiter, attack family labels, and linear-time
//! repetitive decoy collapse used by FastSyntax v13.3.

use std::collections::HashSet;

pub const META_FEATURES: usize = 64;
const FULL_TCN_MIN_BYTES: usize = 384;

/// Compact 8-byte decision tree node (exact `f32` threshold or leaf delta + 4-byte topology).
#[derive(Clone, Copy, Debug)]
pub struct CompactGbdtNode {
    pub val: f32,
    pub feat: u8,
    pub left: u8,
    pub right: u8,
    pub is_leaf: u8,
}

/// Strictly domain-monotonic boosted decision tree ensemble (200 trees, 5,494 nodes in v13.3).
#[derive(Clone, Debug)]
pub struct V11GbdtArbiter {
    pub base_score: f32,
    pub trees: Vec<Vec<CompactGbdtNode>>,
}

impl V11GbdtArbiter {
    pub fn empty() -> Self {
        Self {
            base_score: 0.0,
            trees: Vec::new(),
        }
    }

    pub fn node_count(&self) -> usize {
        self.trees.iter().map(|t| t.len()).sum()
    }

    /// Evaluate the full boosted tree ensemble in ~2-4 microseconds with zero heap allocations.
    #[inline]
    pub fn predict_logit(&self, feats: &[f32; META_FEATURES]) -> f32 {
        let mut acc = self.base_score;
        for tree in &self.trees {
            if tree.is_empty() {
                continue;
            }
            let mut idx = 0usize;
            loop {
                let node = tree[idx];
                if node.is_leaf != 0 {
                    acc += node.val;
                    break;
                }
                let fv = feats[(node.feat as usize).min(META_FEATURES - 1)];
                let next = if fv <= node.val {
                    node.left as usize
                } else {
                    node.right as usize
                };
                if next <= idx || next >= tree.len() {
                    break;
                }
                idx = next;
            }
        }
        acc
    }

    pub fn write_bytes(&self, out: &mut Vec<u8>) {
        out.extend_from_slice(&self.base_score.to_le_bytes());
        out.extend_from_slice(&(self.trees.len() as u16).to_le_bytes());
        for tree in &self.trees {
            out.extend_from_slice(&(tree.len() as u16).to_le_bytes());
            for n in tree {
                out.extend_from_slice(&n.val.to_le_bytes());
                out.push(n.feat);
                out.push(n.left);
                out.push(n.right);
                out.push(n.is_leaf);
            }
        }
    }

    pub fn read_bytes(buf: &[u8], cur: &mut usize) -> Result<Self, &'static str> {
        if *cur + 6 > buf.len() {
            return Err("truncated_gbdt_hdr");
        }
        let base_score = f32::from_le_bytes(buf[*cur..*cur + 4].try_into().unwrap());
        let n_trees = u16::from_le_bytes(buf[*cur + 4..*cur + 6].try_into().unwrap()) as usize;
        *cur += 6;
        let mut trees = Vec::with_capacity(n_trees);
        for _ in 0..n_trees {
            if *cur + 2 > buf.len() {
                return Err("truncated_gbdt_tree_len");
            }
            let n_nodes = u16::from_le_bytes(buf[*cur..*cur + 2].try_into().unwrap()) as usize;
            *cur += 2;
            let bytes = n_nodes.checked_mul(8).ok_or("overflow_gbdt_nodes")?;
            if *cur + bytes > buf.len() {
                return Err("truncated_gbdt_nodes");
            }
            let mut nodes = Vec::with_capacity(n_nodes);
            for chunk in buf[*cur..*cur + bytes].chunks_exact(8) {
                nodes.push(CompactGbdtNode {
                    val: f32::from_le_bytes(chunk[0..4].try_into().unwrap()),
                    feat: chunk[4],
                    left: chunk[5],
                    right: chunk[6],
                    is_leaf: chunk[7],
                });
            }
            *cur += bytes;
            trees.push(nodes);
        }
        Ok(Self { base_score, trees })
    }
}

/// Canonical 7-family attack label mapping.
#[inline]
pub fn family_name(idx: usize) -> &'static str {
    match idx {
        0 => "sqli",
        1 => "xss",
        2 => "traversal",
        3 => "cmdi",
        4 => "ssti_el",
        5 => "ssrf_xxe_deser",
        _ => "nosql_gql_redir",
    }
}

/// Collapses repeated delimiter-bounded chunks (including numbered clones like `<!-- blk-001 -->`,
/// `/* css-002 */`, repeated prose lines, or repeated 64 B filler blocks) while preserving
/// the first occurrence of every pattern and every unique segment.
pub fn collapse_repetitive_decoys(s: &str) -> String {
    if s.len() <= FULL_TCN_MIN_BYTES {
        return s.to_string();
    }
    let b = s.as_bytes();
    let mut out = String::with_capacity(s.len().min(4096));
    let mut seen_norm: HashSet<u64> = HashSet::new();
    let mut start = 0usize;
    let mut i = 0usize;
    while i < b.len() {
        let break_end = if i + 2 < b.len() && &b[i..i + 3] == b"-->" {
            Some(i + 3)
        } else if i + 1 < b.len() && &b[i..i + 2] == b"*/" {
            Some(i + 2)
        } else if b[i] == b'\n'
            || (i + 1 < b.len()
                && b[i + 1] == b' '
                && (b[i] == b']'
                    || (b[i] == b'>' && i.saturating_sub(start) >= 24)
                    || (matches!(b[i], b';' | b'.') && i.saturating_sub(start) >= 32)))
        {
            Some(i + 1)
        } else {
            None
        };

        if let Some(mut end) = break_end {
            while end < b.len() && b[end] == b' ' {
                end += 1;
            }
            while end > start && !s.is_char_boundary(end) {
                end -= 1;
            }
            let chunk = &s[start..end];
            if chunk.len() >= 24 {
                let mut h: u64 = 14695981039346656037;
                let mut prev_dig = false;
                for &c in chunk.as_bytes() {
                    if c.is_ascii_digit() {
                        if !prev_dig {
                            h ^= b'0' as u64;
                            h = h.wrapping_mul(1099511628211);
                            prev_dig = true;
                        }
                    } else {
                        prev_dig = false;
                        h ^= c.to_ascii_lowercase() as u64;
                        h = h.wrapping_mul(1099511628211);
                    }
                }
                if seen_norm.insert(h) {
                    out.push_str(chunk);
                }
            } else {
                out.push_str(chunk);
            }
            start = end;
            i = end;
            continue;
        }
        i += 1;
    }
    if start < b.len() {
        out.push_str(&s[start..]);
    }
    if out.len() > 1024 {
        let ob = out.as_bytes();
        let mut dedup = String::with_capacity(out.len().min(4096));
        let mut seen_blk: HashSet<u64> = HashSet::new();
        let mut pos = 0usize;
        while pos < ob.len() {
            let mut end = (pos + 64).min(ob.len());
            while end > pos && !out.is_char_boundary(end) {
                end -= 1;
            }
            if end == pos {
                break;
            }
            let blk = &out[pos..end];
            if blk.len() == 64 {
                let mut h: u64 = 14695981039346656037;
                for &c in blk.as_bytes() {
                    h ^= c.to_ascii_lowercase() as u64;
                    h = h.wrapping_mul(1099511628211);
                }
                if seen_blk.insert(h) {
                    dedup.push_str(blk);
                }
            } else {
                dedup.push_str(blk);
            }
            pos = end;
        }
        return dedup;
    }
    out
}
