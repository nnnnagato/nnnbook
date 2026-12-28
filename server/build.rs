fn main() {
    // rust-embed exige que la carpeta exista aunque la web aún no esté compilada.
    let _ = std::fs::create_dir_all("../web/dist");
    println!("cargo:rerun-if-changed=../web/dist");
}
