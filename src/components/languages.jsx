import PropTypes from 'prop-types';
import SectionTable from './section-table';

function hasLanguageDetails(entry) {
    return [entry.name, entry.proficiency].some(Boolean);
}

function LanguageRow({ entry }) {
    return (
        <tr>
            <td className="data" colSpan={2}>
                {(entry.name || entry.proficiency) && (
                    <span className="experience">
                        {[entry.name, entry.proficiency].filter(Boolean).join(' · ')}
                    </span>
                )}
            </td>
        </tr>
    );
}
LanguageRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Languages({ entries }) {
    const visibleEntries = entries.filter(hasLanguageDetails);

    return (
        <SectionTable title="Languages" emptyMessage="No languages added yet.">
            {visibleEntries.map((entry) => <LanguageRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Languages.propTypes = { entries: PropTypes.arrayOf(PropTypes.object).isRequired };
