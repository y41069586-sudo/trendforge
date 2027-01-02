# ghget.sh <run> <name> <folder>: fetches film-<name> of a run
rm -rf "$3"
R=repos/y41069586-sudo/trendforge; A=$(gh api "$R/actions/runs/$1/artifacts?per_page=100" --jq ".artifacts[]|select(.name==\"film-$2\")|.id"); mkdir -p $3; gh api $R/actions/artifacts/$A/zip > $3/a.zip && unzip -oq $3/a.zip -d $3 && rm $3/a.zip; ls -la $3 | head; ls $3/frames | wc -l
