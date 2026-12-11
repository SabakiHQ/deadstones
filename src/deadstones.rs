use crate::rand::Rand;
use crate::pseudo_board::*;

pub fn guess(mut board: PseudoBoard, finished: bool, iterations: usize, rand: &mut Rand) -> Vec<Vertex> {
    let floating = match finished {
        true => {
            let floating = board.get_floating_stones();

            for &v in &floating {
                board.set(v, 0);
            }

            floating
        },
        false => vec![]
    };

    let map = get_probability_map(&board, iterations, rand);
    let mut result = vec![];
    let mut done = vec![];

    for vertex in 0..map.len() {
        let sign = match board.get(vertex) {
            Some(x) if x != 0 && !done.contains(&vertex) => x,
            _ => continue
        };

        let chain = board.get_chain(vertex);
        let probability = chain.iter()
            .filter_map(|&v| map.get(v).cloned())
            .sum::<f32>() / chain.len() as f32;

        let dead = probability * (sign as f32) < 0.0;

        for c in chain.into_iter() {
            if dead {
                result.push(c);
            }

            done.push(c);
        }
    }

    if !finished {
        return result;
    }

    // Preserve life & death status of related chains

    let mut done = vec![];
    let mut updated_result = floating;

    for &vertex in &result {
        if done.contains(&vertex) {
            continue;
        }

        let related = board.get_related_chains(vertex);
        let dead_probability = related.iter()
            .filter(|&v| result.contains(v))
            .count() as f32
            / related.len() as f32;

        let dead = dead_probability > 0.5;

        for v in related.into_iter() {
            if dead {
                updated_result.push(v);
            }

            done.push(v);
        }
    }

    updated_result
}

pub fn get_probability_map(board: &PseudoBoard, iterations: usize, rand: &mut Rand) -> Vec<f32> {
    let mut result = board.data.iter().map(|_| (0, 0)).collect::<Vec<_>>();

    for i in 0..iterations {
        let sign = if i < iterations / 2 { -1 } else { 1 };
        let area_map = play_till_end(board.clone(), sign, rand);

        for v in 0..area_map.data.len() {
            let s = match area_map.get(v) {
                Some(x) => x,
                None => continue
            };

            if let Some(slots) = result.get_mut(v) {
                if s == -1 {
                    slots.0 += 1;
                } else if s == 1 {
                    slots.1 += 1;
                }
            }
        }
    }

    result
    .into_iter()
    .map(|(n, p)| match p + n {
        0 => 0.0,
        _ => p as f32 * 2.0 / (p + n) as f32 - 1.0
    })
    .collect()
}

pub fn play_till_end(mut board: PseudoBoard, mut sign: Sign, rand: &mut Rand) -> PseudoBoard {
    let mut illegal_vertices = vec![];
    let mut finished = (false, false);
    let mut free_vertices = (0..board.data.len())
        .filter(|&v| board.get(v) == Some(0))
        .collect::<Vec<_>>();

    // Captures reopen vertices, so in a repeating position (e.g. a multi-stone
    // capture cycle) the fill loop could otherwise run forever. A normal playout
    // finishes in about `area` moves; this generous cap only trips on a genuine
    // cycle, guaranteeing termination without full superko bookkeeping (issue #10).
    let max_moves = board.data.len() * 10;
    let mut move_count = 0;

    while free_vertices.len() > 0 && (!finished.0 || !finished.1) && move_count < max_moves {
        let mut made_move = false;

        while free_vertices.len() > 0 {
            let random_index = rand.range(0, free_vertices.len() as i32) as usize;
            let vertex = *free_vertices.get(random_index).unwrap_or(&0);

            free_vertices.remove(random_index);

            if let Some(mut freed_vertices) = board.make_pseudo_move(sign, vertex) {
                free_vertices.append(&mut freed_vertices);

                if sign < 0 {
                    finished.0 = false;
                } else {
                    finished.1 = false;
                }

                made_move = true;
                move_count += 1;
                break;
            } else {
                illegal_vertices.push(vertex);
            }
        }

        if sign > 0 {
            finished.0 = !made_move;
        } else {
            finished.1 = !made_move;
        }

        free_vertices.append(&mut illegal_vertices);
        sign = -sign;
    }

    // Patch holes

    for vertex in 0..board.data.len() {
        if board.get(vertex) != Some(0) {
            continue;
        }

        let mut sign = 0;

        for n in board.get_neighbors(vertex).into_iter() {
            let s = board.get(n);

            if s == Some(1) || s == Some(-1) {
                sign = s.unwrap_or(0);
                break;
            }
        }

        if sign != 0 {
            board.set(vertex, sign);
        }
    }

    board
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rand::Rand;

    const B: Sign = 1;
    const W: Sign = -1;

    // End-to-end (issue #10): a single-eye white group walled in by black must be
    // reported dead. Before the capture fix, playouts could never take it, so it
    // read as alive regardless of iterations.
    #[test]
    fn single_eye_group_is_detected_as_dead() {
        #[rustfmt::skip]
        let data = vec![
            B, B, B, B, B,
            B, W, W, W, B,
            B, W, 0, W, B,
            B, W, W, W, B,
            B, B, B, B, B,
        ];
        let board = PseudoBoard {data, width: 5};

        let dead = guess(board, true, 100, &mut Rand::new(42));
        for ring_stone in [6, 7, 8, 11, 13, 16, 17, 18] {
            assert!(
                dead.contains(&ring_stone),
                "ring stone {} should be dead; got {:?}", ring_stone, dead
            );
        }
    }

    // A chain whose points went to either side equally often is not dead. The
    // comparison used to go through f32::signum, for which 0.0 is positive, so
    // an exact tie counted against White only. Without playouts everything is
    // a tie.
    #[test]
    fn a_tie_is_not_dead_for_either_color() {
        #[rustfmt::skip]
        let data = vec![
            B, 0, W,
            0, 0, 0,
            W, 0, B,
        ];

        for finished in [false, true] {
            let board = PseudoBoard {data: data.clone(), width: 3};
            let dead = guess(board, finished, 0, &mut Rand::new(1));

            assert!(dead.is_empty(), "nothing should be dead; got {:?}", dead);
        }
    }

    // play_till_end must always terminate, even on a ko-ish board where captures
    // keep reopening points. If the move cap regressed this would hang.
    #[test]
    fn play_till_end_terminates() {
        #[rustfmt::skip]
        let data = vec![
            0, W, 0,
            W, 0, W,
            B, W, B,
        ];
        let board = PseudoBoard {data, width: 3};

        let result = play_till_end(board, B, &mut Rand::new(7));
        assert_eq!(result.data.len(), 9);
    }
}
