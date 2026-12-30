# gh.sh [run]: jobs of the newest film run, short
R=repos/y41069586-sudo/trendforge; ID=${1:-$(gh api "$R/actions/runs?per_page=20" --jq '[.workflow_runs[]|select(.name=="Engine film")][0].id')}
echo "$ID $(gh api $R/actions/runs/$ID --jq '.status+" "+(.conclusion//"")')"; gh api "$R/actions/runs/$ID/jobs?per_page=100" --jq '.jobs[]|[.name[0:14],.status,(.conclusion//"")]|join(" ")' | sort | uniq -c | sort -rn | head -30
