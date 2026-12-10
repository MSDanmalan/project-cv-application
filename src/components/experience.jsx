import '../styles/experience.css'
import PropTypes from 'prop-types'

export default function Experience({ companyName, positionTitle, workDuration, jobResponsibilities }) {
    const hasExperience = companyName || positionTitle || workDuration || jobResponsibilities;

    return (
        <table>
            <caption className="visuallyHidden">Experience</caption>
            <tbody>
                <tr className="sectionTitleRow">
                    <th className='title' colSpan={2}>Experience</th>
                </tr>
                {hasExperience ? (
                    <tr>
                        {workDuration && <th className='date' scope="row"><time dateTime={workDuration}>{workDuration}</time></th>}
                        <td className='data' colSpan={workDuration ? undefined : 2}>
                            {(positionTitle || companyName) && (
                                <span className="experience">
                                    {[positionTitle, companyName].filter(Boolean).join(', ')}
                                </span>
                            )}
                            {jobResponsibilities && <p>{jobResponsibilities}</p>}
                        </td>
                    </tr>
                ) : (
                    <tr>
                        <td className='data' colSpan={2}>No experience details added yet.</td>
                    </tr>
                )}
            </tbody>
        </table>
    )
}

Experience.propTypes = {
    companyName: PropTypes.string,
    positionTitle: PropTypes.string,
    workDuration: PropTypes.string,
    jobResponsibilities: PropTypes.string,
}
