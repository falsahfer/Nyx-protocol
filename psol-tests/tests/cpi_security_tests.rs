mod common;
use common::*;

#[tokio::test]
async fn test_program_smoke() -> common::TestResult {
    // Placeholder: the current program doesn't implement CPI-authorization features,
    // but we keep this file as a smoke test so the suite stays compiling.
    let mut ctx = TestContext::new().await;
    ctx.initialize_program().await?;
    Ok(())
}

